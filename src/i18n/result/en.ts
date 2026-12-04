// The result screen: win or loss, rewards, the MVP, tips to get stronger and the rating ask. A part
// of en.ts's table; every other language's result/<lang>.ts matches it key for key.

export const result = {
  won: 'Victory!',
  lost: 'The wall has fallen',
  stats: 'Wave {wave}   Kills {kills}   Time {time}',
  revive: 'Revive: full wall',
  reward: '+{n}',
  earned: 'Earned',
  firstClear: 'Stage cleared! The next one is open',
  unlockHero: '{name} unlocked!',
  doubled: '×2',
  doublesLeft: '{n}/{total} left today',
  mvp: 'MVP',
  tips: 'How to get stronger',
  tip: {
    potions: { name: 'Level up potions', desc: 'Every level adds damage' },
    workshop: { name: 'Workshop', desc: 'A thicker wall, more starting gold' },
    stage: { name: 'Change stage', desc: 'Earn crystals on an easier stage' },
    now: 'Do this first',
  },
  continue: 'Continue',
  feedback: { ask: 'Enjoying Potion Siege so far?', note: 'Anything to tell us? (optional)', send: 'Send', thanks: 'Thank you!', skip: 'Not now' },
  nextStage: 'Next Stage',
  back: 'Home',
};
