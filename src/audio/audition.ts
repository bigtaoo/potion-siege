// The dev-only audition page (sound-test.html): every effect and every loop, through the same
// engine the game uses, so the throttle, the crossfades, the volumes and the duck are what the
// player hears.

import { CHEST_OPEN, starCue, UNLOCK, UPGRADE, type Cue } from './cues';
import { GameAudio } from './engine';
import { SONGS, songLength, TRACK_IDS, type TrackId } from './music';
import { SAMPLE_IDS } from './samples';
import { SFX_IDS, type SfxId } from './sfx';

const audio = new GameAudio();
audio.attach();
void audio.ready('web');
Object.assign(window, { __audio: audio });

const plain = (id: SfxId): Cue => ({ id });

const SOUNDS: [group: string, cue: Cue, name: string, note: string][] = [
  ['ui', plain('tap'), '点击 Tap', '所有按钮'],
  ['ui', plain('summon'), '召唤 Summon', '召唤一瓶药剂'],
  ['ui', plain('merge'), '合成 Merge', '咕嘟咕嘟的混合声'],
  ['ui', plain('levelup'), '升级 Level up', '选技能、重酿、新反应'],
  ['ui', plain('crystal'), '晶石 Crystal', '领取晶石、新格子'],
  ['ui', plain('chest'), '宝箱 Chest', '商店免费宝箱'],
  ['reward', CHEST_OPEN, '开宝箱 Chest open', 'CHEST_OPEN：锁扣、开盖、光涌出'],
  ['reward', UPGRADE, '强化 Upgrade', 'UPGRADE：买强化，两下铁砧，再一串上行'],
  ['reward', UNLOCK, '解锁 Unlock', 'UNLOCK：钥匙一转，和弦展开'],
  ['reward', starCue(0), '星星 ★1', 'starCue(0)'],
  ['reward', starCue(1), '星星 ★2', 'starCue(1)：高一级'],
  ['reward', starCue(2), '星星 ★3', 'starCue(2)：再高一级'],
  ['hit', plain('hitArcane'), '奥术 Arcane', '电弧 zap'],
  ['hit', plain('hitFire'), '火焰 Fire', '呼的一声 whoosh'],
  ['hit', plain('hitIce'), '冰霜 Ice', '碎裂 crack'],
  ['hit', plain('hitLightning'), '闪电 Lightning', '噼啪 crackle'],
  ['hit', plain('hitPoison'), '腐蚀 Corrosion', '滋滋 fizz'],
  ['hit', plain('hitWind'), '风 Wind', '一阵风 gust'],
  ['hit', plain('hitLight'), '光芒 Light', '清亮的叮 + 微光上扬'],
  ['hit', plain('hitMetal'), '水银 Mercury', '沉的液态金属一滴'],
  ['hit', plain('hitVine'), '荆棘 Thorns', '藤鞭破空 + 刺入'],
  ['hit', plain('hitResin'), '琥珀 Amber', '玻璃轻敲 + 黏黏的啵'],
  ['hit', plain('hitComet'), '彗 Comet', '下落呼哨 + 闷咚'],
  ['hit', plain('hitKiss'), '魅 Charm', '上扬的啾 + 竖琴'],
  ['battle', plain('kill'), '敌人倒下 Kill', '发条零件散落'],
  ['battle', plain('blast'), '炼金爆瓶 Blast', '闷响 + 火焰 + 碎玻璃'],
  ['battle', plain('wallHit'), '城墙受击 Wall hit', '石头闷响'],
  ['battle', plain('wave'), '新一波 Wave', '铜号 + 钟'],
  ['battle', plain('boss'), 'BOSS 来袭', '低音号 + 锣 + 齿轮'],
  ['battle', plain('horde'), '大军 Horde', '战鼓 + 两声低号'],
  ['battle', plain('win'), '胜利 Win', '小号角 fanfare'],
  ['battle', plain('lose'), '失败 Lose', '下行小调'],
];

function button(name: string, note: string, onTap: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.innerHTML = `<b>${name}</b><small>${note}</small>`;
  b.addEventListener('click', onTap);
  return b;
}

for (const [group, cue, name, note] of SOUNDS) {
  const box = document.querySelector(`[data-group="${group}"]`)!;
  box.append(button(name, note, () => audio.cue(cue)));
}
// a burst like a crowded wave: twenty hits of each kind in one frame, then a stream
const hits = SOUNDS.filter(([g]) => g === 'hit').map(([, c]) => c.id);
document.querySelector('[data-group="hit"]')!.append(
  button('连发 Spam ×120', '60 帧内 120 次命中', () => {
    let f = 0;
    const tick = () => {
      for (let i = 0; i < 2; i++) audio.play(hits[(f + i) % hits.length], { pan: Math.random() * 1.2 - 0.6 });
      for (let i = 0; i < 2; i++) audio.play('kill', { pan: Math.random() - 0.5, gain: 0.8 });
      if (++f < 60) requestAnimationFrame(tick);
    };
    tick();
  }),
);

const NAMES: Record<TrackId, string> = {
  workshop: '工坊 Workshop',
  workshop2: '工坊二 Workshop 2',
  battle: '战斗 Battle',
  battle2: '战斗二 Battle 2',
  boss: 'BOSS',
  victory: '胜利 Victory',
  defeat: '失败 Defeat',
};
const music = document.getElementById('music')!;
const tracks: [TrackId | null, string, string][] = [
  ...TRACK_IDS.map((id): [TrackId, string, string] => [id, NAMES[id], `${SONGS[id].bpm} BPM，${Math.round(songLength(id))} 秒`]),
  [null, '停止 Stop', '淡出'],
];
let timers: ReturnType<typeof setTimeout>[] = [];
/** Plays `id` and lights its button; a tap of its own also ends a running sequence. */
function pick(id: TrackId | null, own = true): void {
  if (own) timers.forEach(clearTimeout);
  if (own) timers = [];
  audio.music(id);
  musicButtons.forEach((x, i) => x.classList.toggle('on', tracks[i][0] === id && id !== null));
}
const musicButtons = tracks.map(([id, name, note]) => button(name, note, () => pick(id)));
music.append(...musicButtons);
// a battle with a boss, as the game plays it: battle, the boss cutting in, the victory tune
music.append(
  button('整场 Battle → Boss → Victory', '8 秒战斗，8 秒 Boss，再胜利', () => {
    pick('battle');
    timers = [setTimeout(() => pick('boss', false), 8000), setTimeout(() => pick('victory', false), 16000)];
  }),
);

const prefs = { music: true, sfx: true, musicVol: 1, sfxVol: 1 };
const toggles = document.getElementById('toggles')!;
for (const [key, name] of [['music', '音乐 Music'], ['sfx', '音效 SFX']] as const) {
  const b = button(name, '开 ON', () => {
    prefs[key] = !prefs[key];
    audio.prefs(prefs);
    b.classList.toggle('on', prefs[key]);
    b.querySelector('small')!.textContent = prefs[key] ? '开 ON' : '关 OFF';
  });
  b.classList.add('on');
  toggles.append(b);
}
const ad = button('模拟广告 Ad (3 s)', 'Game.mute(true) → 静音', () => {
  audio.ad(true);
  ad.classList.add('on');
  setTimeout(() => {
    audio.ad(false);
    ad.classList.remove('on');
  }, 3000);
});
toggles.append(ad);

// the volumes, as the settings' sliders set them (the game squares them, mix.ts volumeGain)
const volumes = document.getElementById('volumes')!;
for (const [key, name] of [['musicVol', '音乐音量'], ['sfxVol', '音效音量']] as const) {
  const label = document.createElement('label');
  const slider = document.createElement('input');
  Object.assign(slider, { type: 'range', min: '0', max: '100', value: '100' });
  const shown = document.createElement('small');
  shown.textContent = '100%';
  slider.addEventListener('input', () => {
    prefs[key] = Number(slider.value) / 100;
    audio.prefs(prefs);
    shown.textContent = `${slider.value}%`;
  });
  label.append(name, slider, shown);
  volumes.append(label);
}

// the duck: the music dips under a reaction or a spell and comes back; with no music on, the
// battle loop starts first
const ducks = document.getElementById('ducks')!;
const duckWith = (cue: Cue) => () => {
  if (!audio.status().playing) pick('battle');
  audio.cue(cue);
};
ducks.append(
  button('爆瓶压低 Bomb duck', 'blast，音乐压低约一秒', duckWith({ id: 'blast', duck: true })),
  button('反应压低 Reaction duck', `${SAMPLE_IDS[0]}，音乐压低`, duckWith({ id: SAMPLE_IDS[0], duck: true })),
);

const status = document.getElementById('status')!;
setInterval(() => {
  const s = audio.status();
  status.textContent = ` [${s.state} · 音效 ${s.sfx}/${SFX_IDS.length} · 音乐 ${s.tracks.join(', ') || '…'} · 在放 ${s.playing ?? '—'}]`;
}, 300);
