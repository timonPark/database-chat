import { existsSync } from 'fs';
import { copyFile, mkdir, readdir, readFile, writeFile } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

export type Platform = 'mac' | 'windows';

export const TEMPLATES_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'templates');

// 화면에 나오는 제품 이름. 공유 화면의 PRODUCT_NAME 자리표시를 채운다.
const SCREEN = path.join('public', 'index.html');
const PRODUCT_NAME = '{{PRODUCT_NAME}}';
const PROVIDER_NAMES: Record<string, string> = { claude: 'Claude', gemini: 'Gemini', codex: 'Codex' };
const DATABASE_NAMES: Record<string, string> = {
  mongodb: 'Mongo', mysql: 'MySQL', postgresql: 'PostgreSQL', oracle: 'Oracle', mssql: 'MSSQL',
};

/** 조합이 쓰는 templates/ 아래의 폴더. 공유 폴더(templates/shared/<OS>/<범위>)가 먼저이고 템플릿이 마지막이다. */
export function templateLayers(platform: Platform, provider: string, database: string): string[] {
  const scopes = ['common', ...(database === 'mongodb' ? [] : ['sql']), database, provider];
  const shared = ['all', platform].flatMap((os) => scopes.map((scope) => `shared/${os}/${scope}`));
  return [...shared, `${platform}/${provider}-${database}`];
}

// 템플릿 폴더에 git 몰래 남는 것. node_modules 는 심볼릭 링크 때문에 복사가 실패하거나 설치된 것으로 오판되고,
// Finder 가 만든 .DS_Store 는 여러 폴더에 있어 겹친 파일로 보인다
const LEFTOVERS = ['node_modules', '.DS_Store'];

async function listFiles(dir: string, relative = ''): Promise<string[]> {
  if (!existsSync(dir)) return [];
  const entries = await readdir(path.join(dir, relative), { withFileTypes: true });
  const nested = entries.filter((entry) => !LEFTOVERS.includes(entry.name)).map((entry) => {
    const file = path.join(relative, entry.name);
    return entry.isDirectory() ? listFiles(dir, file) : [file];
  });
  return (await Promise.all(nested)).flat();
}

async function findSources(layers: string[]): Promise<Map<string, string>> {
  const sources = new Map<string, string>();
  const conflicts: string[] = [];
  for (const layer of layers) {
    for (const file of await listFiles(path.join(TEMPLATES_DIR, layer))) {
      const other = sources.get(file);
      if (other) conflicts.push(`${file} (templates/${other}, templates/${layer})`);
      else sources.set(file, layer);
    }
  }
  if (conflicts.length > 0) throw new Error(`템플릿에 같은 경로의 파일이 겹쳐 만들지 않았습니다:\n  ${conflicts.join('\n  ')}`);
  return sources;
}

/** 공유 파일과 템플릿을 합쳐 targetDir 에 쓴다. 같은 경로가 겹치면 아무것도 쓰지 않고 실패한다. */
export async function composeTemplate(platform: Platform, provider: string, database: string, targetDir: string): Promise<void> {
  const sources = await findSources(templateLayers(platform, provider, database));
  await mkdir(targetDir, { recursive: true });
  for (const [file, layer] of sources) {
    const target = path.join(targetDir, file);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(path.join(TEMPLATES_DIR, layer, file), target);
  }
  const screen = path.join(targetDir, SCREEN);
  const name = `${PROVIDER_NAMES[provider]} ${DATABASE_NAMES[database]}`;
  await writeFile(screen, (await readFile(screen, 'utf-8')).replaceAll(PRODUCT_NAME, name));
}
