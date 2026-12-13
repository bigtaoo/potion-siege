// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. Key for key with settings/en.ts.
import type { Widen } from '../en';
import type { settings as en } from './en';

export const settings: Widen<typeof en> = {
  adBlocked: '已开启广告拦截：看广告领奖励不可用',
  tab: {
    elsewhere: '游戏已在另一个标签页打开，进度保存在那边。',
    playHere: '在这里玩',
  },
  /** The language's own name, for the picker. */
  lang: { name: '简体中文' },
  sound: { language: '语言', settings: '设置', music: '音乐', sfx: '音效', shake: '减少晃动', haptics: '手机振动', hints: '操作提示', hintsEarly: '前 {n} 场战斗总是开启', on: '开', off: '关', privacy: '广告隐私选项', policy: '隐私政策', policyPage: 'https://p.gamestao.com/privacy#zh' },
  legal: { terms: '服务条款', imprint: '经营者信息' },
  rotate: '请竖屏握持手机',
  privacy: {
    title: '游戏统计',
    ask: '可以统计你的玩法吗？游戏会发送匿名游玩数据（到达的波次、战斗时长、合成次数）和一个随机玩家 ID，用来调整平衡。不含姓名，不做广告画像。随时可在设置中更改。',
    allow: '允许',
    decline: '不用了',
    setting: '分享统计',
    id: '玩家 ID：{id}',
    noId: '没有玩家 ID：此设备未发送任何数据。',
    idHelp: '如需查看或删除你的数据，请把此 ID 发送至 support@gamestao.com。',
    copy: '复制',
    copied: '已复制',
    copyFailed: '复制失败',
  },
  update: {
    title: '有新版本',
    body: '游戏的新版本已准备好。下载只需片刻，完成后游戏会自动重启。',
    version: '版本 {v}',
    now: '更新',
    later: '稍后',
    downloading: '正在下载…',
    wait: '请保持应用打开。下载完成后游戏会自动重启。',
    percent: '{n}%',
    restarting: '正在重启…',
    failedTitle: '下载失败',
    failed: '请检查网络后重试。你也可以继续玩当前版本。',
    retry: '重试',
    close: '关闭',
  },
};
