// 프로젝트를 만든 뒤 보이는 보안 안내. LLM 마다 실제로 막는 것만 적는다. 자세한 것은 README 의 "보안" 절에 있다.

const CLAUDE_ATTACHMENT = '질문에 @파일 로 적은 파일은 LLM 에 전달됩니다(.env 는 거부 규칙이 막습니다).';

// Windows 의 Claude 만 도구를 끈다
const CLAUDE_BLOCKING: { windows: string[]; others: string[] } = {
  windows: ['도구를 모두 끄므로 LLM 은 .env 를 읽거나 쓸 수 없습니다.', CLAUDE_ATTACHMENT],
  others: [
    'LLM 이 .env 를 읽거나 쓰는 것을 다 막지 못합니다: npm run schema, MongoDB 의 npm run erd, Claude 사용자 설정에서 Bash 를 허용했을 때의 채팅.',
    CLAUDE_ATTACHMENT,
  ],
};

function blockingOf(provider: string, platform: NodeJS.Platform): string[] {
  if (provider === 'claude') return platform === 'win32' ? CLAUDE_BLOCKING.windows : CLAUDE_BLOCKING.others;
  if (provider === 'gemini') return ['도구를 모두 거부하므로 LLM 은 .env 를 읽거나 쓸 수 없습니다.'];
  return ['셸을 비롯한 도구를 끄므로 LLM 은 .env 를 읽거나 쓸 수 없습니다.'];
}

export function securityNotice(provider: string, platform: NodeJS.Platform = process.platform): string[] {
  return [
    '.env 는 사용자가 직접 관리합니다. LLM 에게 맡기지 마세요.',
    ...blockingOf(provider, platform),
    '한계와 파일 권한: https://github.com/timonPark/database-chat/blob/main/README.ko.md#보안',
  ];
}
