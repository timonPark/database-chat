#!/usr/bin/env tsx
// DB 에서 지운 컬렉션의 상세 파일(collections/<이름>.md)을 지운다. generate-schema.ts 가 전체 업데이트의 끝에 부른다.
// extract-schema.ts 의 결과로 견주면 거기서 빼는 뷰의 상세 파일까지 지우므로 DB 의 이름을 모두 읽는다.
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { MongoClient } from 'mongodb';
import { ENTITY_DIR, detailNames, fileKey } from './detail-files.js';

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

// 다른 프로그램이 열어 둔 파일은 지울 수 없다
function removeDetail(name: string): boolean {
  try {
    fs.rmSync(path.join(ENTITY_DIR, `${name}.md`));
    return true;
  } catch {
    return false;
  }
}

const inDb = new Set((await readDbNames()).map(fileKey));
const dropped = detailNames().filter((name) => !inDb.has(fileKey(name)));
const removed = dropped.filter(removeDetail);
const locked = dropped.filter((name) => !removed.includes(name));
if (removed.length > 0) console.log(`      DB 에 없는 컬렉션의 상세 파일 ${removed.length}개 삭제: ${removed.join(', ')}`);
if (locked.length > 0) console.log(`  ⚠ DB 에 없는 컬렉션의 상세 파일을 지우지 못했습니다: ${locked.join(', ')} (다른 프로그램에서 열려 있으면 닫고 전체 업데이트를 다시 실행하세요)`);
