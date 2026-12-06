// The HUD's word on each wave as it comes in (Hud.ts): the banner across the field ("Wave n/10",
// the boss's, the horde's), and under it, on the wave a kind first comes in, its name and what it
// fears, a new chapter boss's card instead, or endless mode's move to the next chapter's field.
// Other lines take the newcomer's place for a while (note).

import { Container } from 'pixi.js';
import { t, type TextKey } from '../i18n';
import type { Battle } from '../sim/battle';
import { resists } from '../sim/enemies';
import { isHordeWave } from '../sim/horde';
import { BALANCE, BOSS_KINDS, ENEMY_KINDS, isBoss, type BattleEvent, type BossKind } from '../sim/types';
import { FIRST_STAGE, FIRST_WAVE, bossForStage, endlessBoss, endlessChapter } from '../sim/waves';
import { BossPreview } from './bossPreview';
import { bossCard } from './hudBossCard';
import { P } from './kit';
import { label } from './ui';
import { DESIGN_W } from './viewport';

/** The wave banner's height; a boss wave's goes down the field, out of the way of the boss
 *  coming in at the top, with the boss card under it. */
export const BANNER_Y = 270;
const BOSS_BANNER_Y = 620;
const BOSS_CARD_Y = 850;

export class WaveNews extends Container {
  readonly banner = label('', 76, { fill: P.gold });
  /** Under the wave banner, on the wave a kind first comes in: its name and what it fears. */
  readonly newcomer = label('', 44, { wordWrap: true, wordWrapWidth: 960, breakWords: true, align: 'center' });
  /** A new chapter boss's card: its art, name, what it does and what it is weak to. */
  readonly bossCard = new Container();
  private readonly preview = new BossPreview(BOSS_CARD_Y);
  private bannerTime = 0;
  /** The banner's size before its pop: small enough that a long line stays on the board at the pop's peak. */
  private bannerFit = 1;
  private newcomerTime = 0;

  constructor() {
    super();
    // high on the field, above where the enemies walk in, so it does not hide them
    this.banner.position.set(DESIGN_W / 2, BANNER_Y);
    this.banner.alpha = 0;
    this.newcomer.position.set(DESIGN_W / 2, 370);
    this.newcomer.alpha = 0;
    this.addChild(this.banner, this.newcomer, this.bossCard, this.preview);
  }

  /** A new battle: nothing showing. */
  reset(): void {
    this.bannerTime = 0;
    this.banner.alpha = 0;
    this.newcomerTime = 0;
    this.newcomer.alpha = 0;
    this.bossCard.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.preview.reset();
  }

  /** The newcomer's line grown by `k` for a small board, wrapped narrower to stay on it. */
  legible(k: number): void {
    this.newcomer.scale.set(Math.min(k, 1.3));
    this.newcomer.style.wordWrapWidth = 960 / Math.min(k, 1.3);
  }

  /** Each wave's banner as it comes in (`waveLabel` its plain words), and who is new on it;
   *  `firstBoss`: stage 1's boss gets the new-enemy card too (game/battleTips.ts). */
  react(events: BattleEvent[], battle: Battle | null, firstBoss: boolean, waveLabel: (n: number) => string): void {
    this.preview.react(events, battle);
    for (const ev of events) {
      if (ev.type !== 'wave') continue;
      this.show(ev.boss ? t('bossWave') : isHordeWave(ev.wave) ? t('hordeWave') : waveLabel(ev.wave), ev.boss ? BOSS_BANNER_Y : BANNER_Y);
      const stage = battle?.setup.stage;
      // endless mode brings in every other chapter's boss in turn: each gets its card on its first lap
      const visitor = battle?.setup.endless && ev.boss ? endlessBoss(ev.wave) : undefined;
      const firstLap = ev.wave - BALANCE.waves.count <= (BOSS_KINDS.length - 1) * BALANCE.endless.bossEvery;
      const kind =
        visitor && visitor !== bossForStage(BALANCE.endless.stage)
          ? firstLap ? visitor : undefined
          : (ENEMY_KINDS.find((k) => FIRST_STAGE[k] > 1 && FIRST_STAGE[k] === stage && FIRST_WAVE[k] === ev.wave) ?? (firstBoss && ev.boss && stage ? bossForStage(stage) : undefined));
      if (kind) {
        const weak = resists(kind).filter((r) => r.value > 1).map((r) => t(`hero.${r.element}`));
        if (isBoss(kind)) {
          this.newcomer.text = '';
          this.showBoss(kind, weak.join(t('listSep')));
        } else this.newcomer.text = t('newEnemy', { name: t(`enemy.${kind}`), weak: weak.join(t('listSep')) });
        this.newcomerTime = 5;
      } else if (battle?.setup.endless && ev.wave > 1 && endlessChapter(ev.wave) !== endlessChapter(ev.wave - 1)) {
        // endless mode moves on to the next chapter's field: say where
        this.newcomer.text = t('endlessChapter', { name: t(`chapter.name.${BALANCE.chapters[endlessChapter(ev.wave) - 1].id}` as TextKey) });
        this.newcomerTime = 5;
      }
    }
  }

  /** How much of the field's top the news covers just now, 0 to 1: the wave banner up there (not
   *  a boss wave's, lower down) or the line under it, as they fade. The opening hint gives way. */
  get cover(): number {
    const banner = this.banner.y === BANNER_Y ? this.banner.alpha : 0;
    return Math.max(banner, this.newcomer.text ? this.newcomer.alpha : 0);
  }

  /** A line where the new enemy's goes, for `seconds`; '' takes it away. */
  note(text: string, seconds: number): void {
    this.newcomer.text = text;
    this.newcomerTime = text ? seconds : 0;
  }

  /** The line in the newcomer's place while it shows, else ''. */
  get noted(): string {
    return this.newcomerTime > 0 ? this.newcomer.text : '';
  }

  private showBoss(kind: BossKind, weak: string): void {
    bossCard(this.bossCard, kind, weak);
    // under the BOSS WAVE banner
    this.bossCard.position.set(DESIGN_W / 2, BOSS_CARD_Y);
  }

  /** A line in the wave banner's place. */
  show(text: string, y = BANNER_Y): void {
    this.banner.text = text;
    this.banner.y = y;
    this.banner.scale.set(1);
    this.bannerFit = Math.min(1, (DESIGN_W - 40) / (this.banner.width * 1.18));
    this.bannerTime = 2;
  }

  /** `dt` seconds on: the banner pops and fades, the newcomer's line and card fade; both stand
   *  still in a pause, the banner's time starting over. */
  update(dt: number, b: Battle): void {
    this.bannerTime = b.paused ? 0 : Math.max(0, this.bannerTime - dt);
    this.banner.alpha = Math.min(1, this.bannerTime);
    this.banner.scale.set(this.bannerFit * (1 + Math.max(0, this.bannerTime - 1.7) * 0.6));
    this.newcomerTime = b.paused ? this.newcomerTime : Math.max(0, this.newcomerTime - dt);
    this.newcomer.alpha = Math.min(1, this.newcomerTime);
    this.bossCard.alpha = this.newcomer.alpha;
    this.bossCard.scale.set(1 + Math.max(0, this.newcomerTime - 4.8) * 0.8);
    this.preview.update(dt, b);
  }
}
