// Settings and the app around the game: language, sound, play statistics, another open tab, ad
// blockers, updates. A part of en.ts's table; every other language's settings/<lang>.ts matches it
// key for key.

export const settings = {
  adBlocked: 'Ad blocker on: rewards from ads are off',
  tab: {
    elsewhere: 'The game is open in another tab, and your progress is saved there.',
    playHere: 'Play here',
  },
  /** The language's own name, for the picker. */
  lang: { name: 'English' },
  sound: { language: 'Language', settings: 'Settings', music: 'Music', sfx: 'Sound', shake: 'Reduce shake', haptics: 'Vibration', hints: 'Hints', hintsEarly: 'On anyway in the first {n} battles', on: 'ON', off: 'OFF', privacy: 'Ad privacy choices', policy: 'Privacy policy', policyPage: 'https://p.gamestao.com/privacy' },
  /** The terms of service and the imprint beside the privacy policy (view/home/legalLinks.ts). */
  legal: { terms: 'Terms', imprint: 'Imprint' },
  rotate: 'Turn your phone upright',
  /** The consent panel and the play statistics part of the settings (analytics/privacy.ts). */
  privacy: {
    title: 'Play statistics',
    ask: 'May we count how you play? The game sends anonymous play data (the wave you reach, how long battles last, your merges) with a random player ID, so we can balance it. No name, no ad profile. You can change this in Settings at any time.',
    allow: 'Allow',
    decline: 'No thanks',
    setting: 'Share stats',
    id: 'Player ID: {id}',
    noId: 'No player ID: nothing has been sent from this device.',
    idHelp: 'To see or delete your data, email this ID to support@gamestao.com.',
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Copy failed',
  },
  update: {
    title: 'Update available',
    body: 'A new version of the game is ready. It takes a moment to download, then the game restarts.',
    version: 'Version {v}',
    now: 'Update',
    later: 'Later',
    downloading: 'Downloading…',
    wait: 'Keep the app open. The game restarts by itself when the download is done.',
    percent: '{n}%',
    restarting: 'Restarting…',
    failedTitle: 'Download failed',
    failed: 'Check your connection and try again. You can keep playing the version you have.',
    retry: 'Retry',
    close: 'Close',
  },
};
