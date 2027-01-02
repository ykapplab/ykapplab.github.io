// 찰나 웹 설정 파일
export const CONFIG = {
  // 구글 클라우드 콘솔에서 발급받은 웹 클라이언트 ID
  CLIENT_ID: '640617631807-pt7mtamas4eh845i5fnbukpondhbapl3.apps.googleusercontent.com',
  
  // 찰나 안드로이드 앱과 동일한 비공개 AppData 전용 스코프
  SCOPES: 'https://www.googleapis.com/auth/drive.appdata',
  
  // 동기화 매니페스트 파일 이름
  MANIFEST_FILENAME: 'chalna_sync_manifest.json',

  // 자동 동기화 주기(ms) 및 포커스 복귀 최소 쿨다운(ms)
  AUTO_SYNC_INTERVAL_MS: 120000,
  FOCUS_SYNC_COOLDOWN_MS: 30000,

  // 로컬 IndexedDB 이름
  DB_NAME: 'ChalnaWebDB',
  DB_VERSION: 1
};
