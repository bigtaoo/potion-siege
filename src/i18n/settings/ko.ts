// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. Key for key with settings/en.ts.
import type { Widen } from '../en';
import type { settings as en } from './en';

export const settings: Widen<typeof en> = {
  adBlocked: '광고 차단기 사용 중: 광고 보상을 받을 수 없어요',
  tab: {
    elsewhere: '게임이 다른 탭에서 열려 있어요. 진행 상황은 그쪽에 저장돼요.',
    playHere: '여기서 플레이',
  },
  lang: { name: '한국어' },
  sound: { language: '언어', settings: '설정', music: '음악', sfx: '효과음', shake: '흔들림 줄이기', haptics: '진동', hints: '도움말', hintsEarly: '처음 {n}번의 전투에서는 항상 켜져 있어요', on: '켬', off: '끔', privacy: '광고 개인정보 설정', policy: '개인정보 처리방침', policyPage: 'https://p.gamestao.com/privacy' },
  legal: { terms: '이용약관', imprint: '운영자 정보' },
  rotate: '휴대폰을 세로로 돌려 주세요',
  privacy: {
    title: '플레이 통계',
    ask: '플레이 방식을 집계해도 될까요? 밸런스 조정을 위해 익명 플레이 데이터(도달한 웨이브, 전투 시간, 합성 횟수)를 무작위 ID와 함께 보내요. 이름이나 광고 프로필은 포함되지 않아요. 설정에서 언제든 바꿀 수 있어요.',
    allow: '허용',
    decline: '거부',
    setting: '통계 공유',
    id: '플레이어 ID: {id}',
    noId: '플레이어 ID 없음: 이 기기에서 보낸 데이터가 없어요.',
    idHelp: '데이터를 확인하거나 삭제하려면 이 ID를 support@gamestao.com으로 보내 주세요.',
    copy: '복사',
    copied: '복사됨',
    copyFailed: '복사 실패',
  },
  update: {
    title: '업데이트가 있습니다',
    body: '게임의 새 버전이 준비되었습니다. 잠시 다운로드한 뒤 게임이 다시 시작됩니다.',
    version: '버전 {v}',
    now: '업데이트',
    later: '나중에',
    downloading: '다운로드 중…',
    wait: '앱을 열어 두세요. 다운로드가 끝나면 게임이 자동으로 다시 시작됩니다.',
    percent: '{n}%',
    restarting: '다시 시작하는 중…',
    failedTitle: '다운로드 실패',
    failed: '연결을 확인하고 다시 시도하세요. 지금 버전으로 계속 플레이할 수 있습니다.',
    retry: '다시 시도',
    close: '닫기',
  },
};
