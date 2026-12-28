#!/usr/bin/env tsx
// DB 에서 지운 컬렉션의 상세 파일(collections/<이름>.md)을 지운다. generate-schema.ts 가 전체 업데이트의 끝에 부른다.
// extract-schema.ts 의 결과로 견주면 거기서 빼는 뷰의 상세 파일까지 지우므로 DB 의 이름을 모두 읽는다.
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { MongoClient } from 'mongodb';

const ENTITY_DIR = 'collections';

async function readDbNames(): Promise<string[]> {
  const { DB_HOST, DB_PORT, DB_DATABASE, DB_USER_NAME, DB_USER_PASSWORD } = process.env;
  const client = new MongoClient(`mongodb://${DB_USER_NAME}:${DB_USER_PASSWORD}@${DB_HOST ?? 'localhost'}:${DB_PORT ?? '27017'}/${DB_DATABASE}?authSource=admin`);
  await client.connect();
  try {
    const found = await client.db(DB_DATABASE).listCollections({}, { nameOnly: true }).toArray();
    return found.map(({ name }) => name);
  } finally {
    await client.close();
  }
}

// 상세 파일의 이름에는 공백이 없고(generate-schema.ts 의 nameOf), Windows 는 파일 이름의 대소문자를 가리지 않는다
function droppedNames(files: string[], dbNames: string[]): string[] {
  const inDb = new Set(dbNames.map((name) => name.replace(/ /g, '').toLowerCase()));
  return files.filter((file) => file.endsWith('.md')).map((file) => path.basename(file, '.md'))
    .filter((name) => !inDb.has(name.toLowerCase()));
}

const dropped = droppedNames(fs.readdirSync(ENTITY_DIR), await readDbNames());
for (const name of dropped) fs.rmSync(path.join(ENTITY_DIR, `${name}.md`));
if (dropped.length > 0) console.log(`      DB 에 없는 컬렉션의 상세 파일 ${dropped.length}개 삭제: ${dropped.join(', ')}`);
