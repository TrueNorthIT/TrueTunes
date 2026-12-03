// Copy for the retro office awards, quiz survey and Queuedle results board. Music habits only: never appearance or personal life.
// The roasts themselves stay in wrappedCopy.ts (AWARDS); this file holds the certificate furniture and each award's office prop.

import type { AwardId } from './wrappedCopy';

export interface AwardProp {
  /** "For services to ..." line on the certificate. */
  citation: string;
  /** The prop's heading (small caps label). */
  propTitle: string;
  /** The prop's joke, one short line. */
  propJoke: string;
}

export const AWARD_PROPS: Record<AwardId, AwardProp> = {
  earworm: {
    citation: 'For services to the one song nobody can get out of their head',
    propTitle: 'Stuck on the office radio',
    propJoke: 'Maintenance have been called. The song is still there.',
  },
  earlyBird: {
    citation: 'For services to being here before the kettle',
    propTitle: 'Clocking-in card',
    propJoke: 'Stamped before the heating came on.',
  },
  nightOwl: {
    citation: 'For services to making the cleaners wait',
    propTitle: "Cleaner's sign-out sheet",
    propJoke: 'Facilities would like a word. Possibly several.',
  },
  longestTrack: {
    citation: 'For services to the meeting that could have been an email',
    propTitle: 'Meeting invite',
    propJoke: 'Could have been an email. Was an opera.',
  },
  shortestTrack: {
    citation: 'For services to the quickest fire drill in the building',
    propTitle: 'Fire drill',
    propJoke: 'Everyone out, everyone back in, nobody noticed.',
  },
  mostExplicit: {
    citation: 'For services to the swear jar fund',
    propTitle: 'The swear jar',
    propJoke: 'Contributions gratefully received. Pound coins only.',
  },
};

export const CERT_HEAD = 'Employee of the Month';
export const CERT_FOOT = 'Laminated for your convenience.';

// ── Quiz: the staff survey ────────────────────────────────────────────────────────────────────────────────────

export const SURVEY_TITLE = 'Staff Survey';
export const SURVEY_FORM = 'Form HR-7 (rev. 3)';
export const SURVEY_INSTRUCTION = 'Please tick one box. Use black ink. Do not discuss your answer with colleagues.';
export const SURVEY_RIGHT = 'CORRECT';
export const SURVEY_WRONG = 'NOT QUITE';
export const SURVEY_FOOT = 'Your answer has been filed and will be ignored.';

// ── Queuedle: the results board ───────────────────────────────────────────────────────────────────────────────

export const BOARD_TITLE = 'Queuedle Sports Day';
export const BOARD_SUB = 'Official results. The umpire’s decision is final, and slightly biased.';
export const BOARD_CHAMPION_LINES = [
  'Takes the top step, and will mention it at every stand-up.',
  'Wins by a distance. A packed lunch was the only thing in doubt.',
  'The rest of the field has been asked to practise at their desks.',
];
export const BOARD_NO_CHAMPION = 'No champion yet: nobody has played enough games to be on the podium.';
