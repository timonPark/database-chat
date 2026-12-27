// data/exports 의 엑셀 파일을 다룬다. history-db.ts 는 Mac 과 함께 쓰므로 Windows 에 필요한 것은 여기에 둔다.
import fs from 'fs';
import path from 'path';
import type { HistoryDb } from './history-db.js';

// SheetJS 는 객체를 셀 정의로 읽어 빈 칸으로 만든다. 그래서 화면이 만들던 때처럼 ObjectId · 날짜는 문자열로, 중첩 값은 JSON 으로 바꾼다.
export function toExcelRows(rows: Record<string, unknown>[]): Record<string, unknown>[] {
  return (JSON.parse(JSON.stringify(rows)) as Record<string, unknown>[]).map((row) => Object.fromEntries(
    Object.entries(row).map(([key, value]) => [key, value !== null && typeof value === 'object' ? JSON.stringify(value) : value]),
  ));
}

// Windows 는 다른 프로그램(Excel)이 열어 둔 파일을 지우지 못한다. 기록은 이미 지워졌고, 남은 파일은 다음 시작 때 cleanupExports 가 지운다.
export function isFileInUse(e: unknown): boolean {
  return ['EBUSY', 'EPERM'].includes((e as NodeJS.ErrnoException).code ?? '');
}

function unlessInUse(remove: () => void): void {
  try {
    remove();
  } catch (e) {
    if (!isFileInUse(e)) throw e;
    console.log(`[history-db] 열려 있는 엑셀 파일은 다음 시작 때 지웁니다: ${(e as Error).message}`);
  }
}

/** 시작할 때 지운 Session 의 폴더, 기록이 없는 파일, 파일이 없는 기록을 정리한다. */
export function cleanupExports(historyDb: HistoryDb, projectRoot: string): void {
  const root = path.join(projectRoot, 'data/exports');
  const sessions = new Set(historyDb.listSessions().map((session) => session.id));
  for (const folder of fs.existsSync(root) ? fs.readdirSync(root) : []) {
    if (!sessions.has(folder)) unlessInUse(() => fs.rmSync(path.join(root, folder), { recursive: true, force: true }));
  }
  unlessInUse(() => {
    const orphans = historyDb.cleanupOrphans();
    if (orphans.orphanFiles > 0 || orphans.orphanRecords > 0) {
      console.log(`[history-db] 고아 정리: files=${orphans.orphanFiles} records=${orphans.orphanRecords}`);
    }
  });
}
