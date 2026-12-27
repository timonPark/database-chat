// 프로젝트를 만든 뒤 보이는 보안 안내. LLM 마다 실제로 막는 것만 적는다. 자세한 것은 README 의 "보안" 절에 있다.

const BLOCKING: Record<string, string[]> = {
  claude: [
    '채팅에서 LLM 은 .env 를 읽거나 쓸 수 없습니다.',
    'npm run schema 와 npm run erd 에서는 다 막지 못합니다. node 같은 프로그램으로 읽힐 수 있습니다.',
  ],
  gemini: ['도구를 모두 거부하므로 LLM 은 .env 를 읽거나 쓸 수 없습니다.'],
  codex: ['셸을 비롯한 도구를 끄므로 LLM 은 .env 를 읽거나 쓸 수 없습니다.'],
};

export function securityNotice(provider: string): string[] {
  return [
    '.env 는 사용자가 직접 관리합니다. LLM 에게 맡기지 마세요.',
    ...BLOCKING[provider],
    '한계와 파일 권한: https://github.com/timonPark/database-chat/blob/main/README.ko.md#보안',
  ];
}
