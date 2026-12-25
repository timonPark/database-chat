// MySQL 8 의 기본 인증(caching_sha2_password)은 TLS 없는 첫 접속에서 서버 공개키를 받아야 한다.
// 네트워크 중간에서 키를 바꿔치기하면 비밀번호를 알아낼 수 있으므로, 같은 컴퓨터이거나
// 사용자가 .env 에서 허용했을 때만 받는다.
const LOCAL_HOSTS: readonly string[] = ['localhost', '127.0.0.1', '::1'];

export function canRetrievePublicKey(host: string, setting: string | undefined): boolean {
  return LOCAL_HOSTS.includes(host) || setting === 'true';
}

export function connectErrorMessage(err: Error & { code?: string }): string {
  if (err.code !== 'PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED') return `MySQL 연결 실패: ${err.message}`;
  return `MySQL 연결 실패: 다른 컴퓨터의 MySQL 에 암호화하지 않고 접속하려 해서 막았습니다.
네트워크 중간에서 누군가 비밀번호를 알아낼 수 있습니다.
믿을 수 있는 네트워크라면 .env 에 아래 한 줄을 더하고 다시 실행하세요.
  DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true`;
}
