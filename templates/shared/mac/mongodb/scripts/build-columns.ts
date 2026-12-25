import { Code, DBRef, type Document } from 'mongodb';
import type { CollectionSchema } from './load-schema-index.js';
import { getSchema } from './load-schema-index.js';
import type { PipelineAnalysis } from './pipeline-analyze.js';

export interface Column {
  key: string;
  label: string;
  type: string;
  source: string | null;
  sourcePath?: string;
}

export interface ColumnsResult {
  columns: Column[];
  columnConfidence: 'full' | 'partial';
  unmappedKeys: string[];
}

// 비밀번호 · 비밀키로 보이는 필드는 클라이언트로 노출 금지. SQL 템플릿의 isSensitiveColumn 과 같은 판정.
// - 이 문자열이 들어 있으면 민감: passwordHash · user_password · pass_hash · PASSWD
// - 이 단어가 따로 있을 때만 민감: client_secret · clientSecret · userPwd (secretary 같은 이름은 제외)
const SENSITIVE_SUBSTRINGS = ['password', 'passwd', 'passhash'];
const SENSITIVE_WORDS = new Set<string>(['pwd', 'secret']);

export function isSensitiveField(key: string): boolean {
  // 중첩 경로의 점은 남긴다. pass.hash 는 passhash 가 아니다
  const flat = key.toLowerCase().replace(/[^a-z0-9.]/g, '');
  if (SENSITIVE_SUBSTRINGS.some((s) => flat.includes(s))) return true;
  const words = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/);
  return words.some((w) => SENSITIVE_WORDS.has(w));
}

// ObjectId · Date · Decimal128 같은 값은 필드를 가진 문서가 아니므로 그대로 둔다 (DBRef · Code 는 stripValue 가 다룬다)
function isSubdocument(value: unknown): value is Document {
  return value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
}

function stripValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripValue);
  if (value instanceof DBRef) return new DBRef(value.collection, value.oid, value.db, stripDocument(value.fields));
  if (value instanceof Code) return new Code(value.code, value.scope && stripDocument(value.scope));
  return isSubdocument(value) ? stripDocument(value) : value;
}

function stripDocument(doc: Document): Document {
  return Object.fromEntries(
    Object.entries(doc).filter(([key]) => !isSensitiveField(key)).map(([key, value]) => [key, stripValue(value)]),
  );
}

// 필드 이름을 미리 알 수 없어 projection · $unset 으로는 뺄 수 없다. 조회 결과에서 중첩 문서 · 배열까지 걷어 낸다.
export function stripSensitiveFields(docs: Document[]): Document[] {
  return docs.map(stripDocument);
}

function fallbackColumn(key: string, sourcePath?: string): Column {
  return {
    key,
    label: key,
    type: 'unknown',
    source: null,
    ...(sourcePath ? { sourcePath } : {}),
  };
}

function columnFromSchemaField(
  key: string,
  schema: CollectionSchema,
  fieldKey: string,
  sourcePath?: string,
): Column | null {
  const field = schema.byName.get(fieldKey);
  if (!field) return null;
  return {
    key,
    label: field.label,
    type: field.type,
    source: schema.name,
    ...(sourcePath ? { sourcePath } : {}),
  };
}

function collectRowKeys(rows: Document[]): string[] {
  const seen = new Set<string>();
  const order: string[] = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    for (const key of Object.keys(row)) {
      if (isSensitiveField(key)) continue;
      if (!seen.has(key)) {
        seen.add(key);
        order.push(key);
      }
    }
  }
  return order;
}

function firstNonNullSample(rows: Document[], key: string): unknown {
  for (const row of rows) {
    const v = row?.[key];
    if (v !== undefined && v !== null) return v;
  }
  return undefined;
}

function buildColumnsForCollection(
  keys: string[],
  collectionName: string,
  sourcePath?: string,
): { columns: Column[]; unmapped: string[] } {
  const schema = getSchema(collectionName);
  const columns: Column[] = [];
  const unmapped: string[] = [];

  const orderedKeys = schema && keys.length === 0
    ? schema.fields.map((f) => f.key)
    : keys;

  for (const key of orderedKeys) {
    if (isSensitiveField(key)) continue;
    const mapped = schema ? columnFromSchemaField(key, schema, key, sourcePath) : null;
    if (mapped) {
      columns.push(mapped);
    } else {
      columns.push(fallbackColumn(key, sourcePath));
      unmapped.push(key);
    }
  }

  return { columns, unmapped };
}

/**
 * Build columns for a simple /db-query response.
 * When rows is empty, columns are derived entirely from the schema so the UI
 * can render an empty table with proper headers.
 */
export function buildColumnsFromQuery(
  collection: string,
  rows: Document[],
  projection: Record<string, unknown> | undefined,
): ColumnsResult {
  const schema = getSchema(collection);
  const hasProjection = projection && Object.values(projection).some((v) => v === 1 || v === true);
  const projectedKeys = hasProjection
    ? Object.keys(projection!).filter((k) => (projection![k] === 1 || projection![k] === true) && !isSensitiveField(k))
    : null;

  let keys: string[];
  if (rows.length > 0) {
    keys = collectRowKeys(rows);
  } else if (projectedKeys && projectedKeys.length > 0) {
    keys = projectedKeys;
  } else if (schema) {
    keys = schema.fields.map((f) => f.key);
  } else {
    keys = [];
  }

  const { columns, unmapped } = buildColumnsForCollection(keys, collection);
  return {
    columns,
    columnConfidence: unmapped.length === 0 ? 'full' : 'partial',
    unmappedKeys: unmapped,
  };
}

/**
 * Build columns for an aggregation response using the pipeline analysis.
 * When shapeBroken is true, we still try to label root-level keys against the
 * base collection schema and mark unmatched keys as partial.
 */
export function buildColumnsFromPipeline(
  baseCollection: string,
  rows: Document[],
  analysis: PipelineAnalysis,
): ColumnsResult {
  const rootKeys = collectRowKeys(rows);
  const columns: Column[] = [];
  const unmapped: string[] = [];
  // $replaceRoot 로 루트가 lookup 컬렉션으로 바뀌었으면 그 컬렉션 스키마로 라벨링한다.
  const rootCollection: string = analysis.pathToCollection.get('') ?? baseCollection;

  if (!analysis.shapeBroken) {
    // Group keys by which mapping path they belong to (base = "" or nested = "movie", "movie.director", ...)
    const paths = Array.from(analysis.pathToCollection.keys()).sort((a, b) => b.length - a.length);

    for (const key of rootKeys) {
      const nested = firstNonNullSample(rows, key);
      const isObject = nested !== null && typeof nested === 'object' && !Array.isArray(nested);
      const pathHere = paths.find((p) => p === key);

      if (pathHere && isObject) {
        const targetCollection = analysis.pathToCollection.get(pathHere)!;
        const schema = getSchema(targetCollection);
        const nestedKeys = collectRowKeys(rows.map((r) => r[key] as Document));
        for (const innerKey of nestedKeys) {
          const compoundKey = `${key}.${innerKey}`;
          const field = schema?.byName.get(innerKey);
          if (field) {
            columns.push({
              key: compoundKey,
              label: field.label,
              type: field.type,
              source: targetCollection,
              sourcePath: key,
            });
          } else {
            columns.push(fallbackColumn(compoundKey, key));
            unmapped.push(compoundKey);
          }
        }
      } else {
        const baseSchema = getSchema(rootCollection);
        const mapped = baseSchema ? columnFromSchemaField(key, baseSchema, key) : null;
        if (mapped) columns.push(mapped);
        else {
          columns.push(fallbackColumn(key));
          unmapped.push(key);
        }
      }
    }
  } else {
    // shapeBroken — best-effort label against base collection; unknown → raw key
    const baseSchema = getSchema(baseCollection);
    for (const key of rootKeys) {
      const mapped = baseSchema ? columnFromSchemaField(key, baseSchema, key) : null;
      if (mapped) columns.push(mapped);
      else {
        columns.push(fallbackColumn(key));
        unmapped.push(key);
      }
    }
  }

  const confidence: 'full' | 'partial' = analysis.shapeBroken || unmapped.length > 0 ? 'partial' : 'full';
  return { columns, columnConfidence: confidence, unmappedKeys: unmapped };
}
