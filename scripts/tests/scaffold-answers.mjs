// 스캐폴더의 질문에 미리 정한 답을 주고, 파일을 다 만들면 패키지를 설치하기 전에 끝낸다.
// SCAFFOLD 에 "toEnd": true 를 더하면 끝까지 돌리고 진행 표시를 출력한다. 마지막 답은 자동 실행을 할지다.
// 쓰는 법: SCAFFOLD='{"platform":"darwin","answers":["gemini","mysql","existing","npm"]}' node --import tsx --import <이 파일> src/index.ts <이름>
import { registerHooks } from 'node:module';

// 플랫폼은 여기서 바꾼다. 더 먼저 바꾸면 tsx 가 다른 OS 의 esbuild 를 찾는다.
const PROMPTS = `
const { platform, answers, toEnd } = JSON.parse(process.env.SCAFFOLD);
Object.defineProperty(process, 'platform', { value: platform });
export const intro = () => {};
export const outro = () => {};
export const isCancel = () => false;
export const select = async () => answers.shift();
export const confirm = async () => answers.shift();
export const spinner = () => ({ start() {}, stop(message) {
  if (toEnd) console.log(message);
  else if (message === 'Template files copied.') process.exit(0);
} });
`;

registerHooks({
  resolve: (specifier, context, next) => specifier === '@clack/prompts'
    ? { url: `data:text/javascript,${encodeURIComponent(PROMPTS)}`, shortCircuit: true }
    : next(specifier, context),
});
