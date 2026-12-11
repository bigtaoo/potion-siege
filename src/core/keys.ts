// The shell's storage keys and the build stamp.

export const SAVE_KEY = 'mb.save';
/** The language picked in the settings, if any; the device's own language otherwise. */
export const LANG_KEY = 'mb.lang';
/** `version+commit`, stamped at build time (scripts/buildId.mjs), e.g. 0.0.1+61b33eb. */
export const BUILD = __PS_BUILD__;
/** The device's answer to the reminders card (game/reminderBook.ts): wanted, and whether it was answered. */
export const REMINDERS_KEY = 'ps.reminders';
/** The kept remote config envelope (remote/remoteBoot.ts). Not part of the save. */
export const REMOTE_KEY = 'mb.remote';
/** Where proofs of record runs wait until the server has them (board/proofSend.ts). */
export const PROOF_KEY = 'mb.proof';
/** The last invite code answered (social/invite.ts). */
export const INVITE_KEY = 'ps.invite';
/** The player's own notes on friends (social/notes.ts). */
export const NOTES_KEY = 'ps.social';
/** The last fault restart's time (game/faultGuard.ts). */
export const RESTART_KEY = 'ps:faultRestart';
