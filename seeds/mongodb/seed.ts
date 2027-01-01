// MongoDB Atlas Sample Datasets 를 DB 하나로 모아 넣는다. 컬렉션 이름은 <원본 DB>_<컬렉션> (예: mflix_movies)
import { docker, dockerOutput, download, printTables, runSeed, updateEnv, waitUntilReady } from './docker-seed.js';

const CONTAINER = '{{PROJECT_NAME}}-mongodb';
const DATABASE = 'sample_data';
const ARCHIVE_URL = 'https://atlas-education.s3.amazonaws.com/sampledata.archive';
const ARCHIVE_IN_CONTAINER = '/tmp/sampledata.archive';
const LOGIN = ['--username', 'root', '--password', 'changeme', '--authenticationDatabase', 'admin'];
const SOURCES = ['airbnb', 'analytics', 'geospatial', 'guides', 'mflix', 'restaurants', 'supplies', 'training', 'weatherdata'];

const mongosh = (script: string): string[] => ['mongosh', '--quiet', ...LOGIN, '--eval', script];

await runSeed('MongoDB Atlas Sample Datasets', CONTAINER, async () => {
  await waitUntilReady(CONTAINER, mongosh('db.adminCommand({ ping: 1 })'));
  docker('cp', await download(ARCHIVE_URL), `${CONTAINER}:${ARCHIVE_IN_CONTAINER}`);

  console.log('🔄 mongorestore 실행 중... (시간이 걸릴 수 있습니다)');
  const renames = SOURCES.flatMap((name) => ['--nsFrom', `sample_${name}.*`, '--nsTo', `${DATABASE}.${name}_*`]);
  docker('exec', CONTAINER, 'mongorestore', ...LOGIN, `--archive=${ARCHIVE_IN_CONTAINER}`, '--drop', ...renames);

  updateEnv({ DB_DATABASE: DATABASE });
  const list = `db.getSiblingDB('${DATABASE}').getCollectionNames().sort().forEach((name) => print(name))`;
  printTables(dockerOutput(['exec', CONTAINER, ...mongosh(list)]));
});
