// The words of S18's tide, stone and umbra potions (ref/design/s18-units-batch1.md): names, roles,
// tempers, skill cards, perks, talents and their eight reactions. A part fetched with their lazy
// chunk (i18n/army/index.ts), not in the main table. Every other language's kinds2/<lang>.ts
// matches it key for key.

export const kinds2 = {
  hero: { tide: 'Tide Tonic', stone: 'Stone Tonic', umbra: 'Umbra Tonic' },
  role: { tide: 'Wave · soak', stone: 'Quake · stun', umbra: 'Hex · execute' },
  temper: {
    tide: 'Playful: bubbles, giggles and flicks water at you',
    stone: 'Stubborn: brows down, a slow nod, would rather sit',
    umbra: 'Aloof: flickers in and out, a sidelong look, a slow grin',
  },
  skill: {
    tideDamage: { name: 'High Water', desc: 'Tide tonics +40% damage' },
    tideReach: { name: 'Swell', desc: 'Waves 15% wider' },
    tideSurge: { name: 'Surge', desc: 'Every 4th wave is twice as big' },
    tideRiptide: { name: 'Riptide', desc: 'Soaked enemies soak everything near them when they die' },
    tideStorm: { name: 'Storm Surge', desc: 'Conduct ignores its cooldown and reaches 12 enemies' },
    stoneDamage: { name: 'Bedrock', desc: 'Stone tonics +40% damage' },
    stoneReach: { name: 'Wide Quake', desc: 'Quakes 15% wider' },
    stoneTremor: { name: 'Tremor', desc: 'Quakes daze bosses too, for 0.2s (once every 4s)' },
    stoneShatter: { name: 'Shatter', desc: 'A quake breaks tortoise shields; elites take 50% more' },
    stoneVolcano: { name: 'Volcano', desc: 'Magma pools 50% wider and last twice as long' },
    umbraDamage: { name: 'Dusk', desc: 'Umbra tonics +40% damage' },
    umbraHex: { name: 'Deep Hex', desc: 'Hexed enemies take 4% more damage' },
    umbraReap: { name: 'Reap', desc: 'Executes 3% more of an enemy\'s health' },
    umbraNight: { name: 'Nightfall', desc: 'An execute hexes everything near it' },
    umbraTwilight: { name: 'Twilight', desc: 'Eclipse stops bosses for 1s; beams pierce hexed enemies at full strength' },
  },
  perk: {
    tidePlus: 'Soak slows 5% more',
    stonePlus: 'Stuns last 0.1s longer',
    umbraPlus: 'Umbra tonics +15% damage',
  },
  /** Talents by kind: a and b at Lv 10, c and d at Lv 20 (sim/kinds2 reads the picks itself). */
  talent: {
    tide: {
      a: { name: 'Far Wave', desc: 'Waves 25% wider' },
      b: { name: 'Long Soak', desc: 'Soak lasts 2s longer' },
      c: { name: 'Ebb Tide', desc: 'A wave that hits 5 or more mends the wall a little' },
      d: { name: 'Undertow', desc: 'Soaked enemies are dragged back a step' },
    },
    stone: {
      a: { name: 'Aftershock', desc: 'The ground shakes again 0.5s later, at 40%' },
      b: { name: 'Fault Line', desc: 'Stuns last 0.2s longer' },
      c: { name: 'Bulwark', desc: 'Quaking an enemy at the wall mends the wall a little' },
      d: { name: 'Rolling Stone', desc: 'Every 5th throw is a boulder rolling down the road' },
    },
    umbra: {
      a: { name: 'Harvest', desc: 'Executes 4% more of an enemy\'s health' },
      b: { name: 'Long Hex', desc: 'Hex lasts 3s longer' },
      c: { name: 'Night Reaper', desc: 'Each execute charges the commander by 1' },
      d: { name: 'Split Shadow', desc: 'Every 6th throw hits 3 targets' },
    },
  },
  codex: {
    rx: {
      conduct: 'Conduct',
      flashFreeze: 'Flash Freeze',
      overgrow: 'Overgrow',
      mud: 'Mud',
      magma: 'Magma',
      sandstorm: 'Sandstorm',
      eclipse: 'Eclipse',
      blight: 'Blight',
    },
    rxDo: {
      conduct: 'The current runs through the water: every soaked enemy around is struck',
      flashFreeze: 'The soaked enemy freezes solid',
      overgrow: 'Roots run along the water: longer roots, passed to soaked enemies near',
      mud: 'A pool of mud on the ground slows everything in it',
      magma: 'Magma wells up from the crack and burns the ground',
      sandstorm: 'The wind whips up dust: enemies around are blinded and leave the wall alone',
      eclipse: 'The light goes out: enemies around stop, blinded',
      blight: 'A hexed, poisoned enemy passes its poison on when it dies',
    },
  },
};

export type Kinds2Table = typeof kinds2;
