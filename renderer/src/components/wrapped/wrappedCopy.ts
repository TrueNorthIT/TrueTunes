// The words in the player and the OFFICE cards that are not data: titles, labels, awards, quiz banter. Edit freely;
// nothing else needs to change. (Personal-card copy lives in personal/personalCopy.ts.)
// Rules for new lines: tease the queuing, never the person (no looks, no personal life, nothing beyond what they
// queued). Variants are chosen with pick(variants, seed), so a card reads the same every visit.

export const OFFICE_TITLE = {
  kicker: 'TrueTunes Wrapped',
  heading: "The office's 2026",
  lines: [
    'A year of questionable choices, lovingly recorded.',
    'Every song you queued. We kept the receipts.',
    'The speakers saw everything. They have thoughts.',
  ],
};

export const ME_TITLE = {
  kicker: 'Now it gets personal',
  heading: 'Your 2026',
  lines: [
    'Right. Let us talk about you.',
    'This is the bit where we gently, lovingly judge you.',
    'No take-backs. Everybody saw the queue.',
  ],
};

export const LOADING_LINE = 'Warming up the speakers...';
export const ERROR_HEADING = "Couldn't get your Wrapped";
export const ERROR_LINE = 'The speakers are being shy. Have another go in a minute.';
export const EMPTY_OFFICE = {
  heading: 'Nothing here yet',
  line: 'The queue has been suspiciously quiet this year. Queue something and come back.',
};

export const SUMMARY_TITLE = { kicker: 'That was your year', heading: 'Your Wrapped, in one card' };
export const SHARE_NOTE = "Download it, post it, deny it. We'll never tell.";

// ── Office label ──────────────────────────────────────────────────────────────────────────────────────────────

export interface LabelCopy {
  title: string;
  emoji: string;
  lines: string[];
}

export const OFFICE_LABELS: Record<OfficeLabelId, LabelCopy> = {
  'friday-feeling': {
    title: 'The Friday Feeling',
    emoji: '🎉',
    lines: [
      'Friday is when this office finds its taste. Productivity is down, volume is up.',
      'Busiest queuing day: Friday. Strange how the playlist wakes up the moment the laptops close.',
      'You all save the good stuff for Friday. The other four days are just warm-up acts.',
    ],
  },
  'morning-people': {
    title: 'The Morning People',
    emoji: '☀️',
    lines: [
      'Most of your queuing happens before lunch. Up with the lark, and with the aux cord.',
      'You are loudly, unapologetically morning people. Nobody asked, but here we are.',
      'Coffee in one hand, queue button in the other. Before noon, no less.',
    ],
  },
  'afternoon-slump': {
    title: 'The Afternoon Slump',
    emoji: '😴',
    lines: [
      'Peak queuing is between two and five. The music is doing the heavy lifting, then.',
      'The 3pm wobble hits and out come the tunes. We see what you are doing.',
      'Nothing says "I have finished my tasks" like a queue binge at half three.',
    ],
  },
  'creatures-of-habit': {
    title: 'Creatures of Habit',
    emoji: '🔁',
    lines: [
      'You queue the same few artists again and again. Comfort food, but for ears.',
      'Variety is not your thing. You found a sound and you are sticking to it.',
      'Different day, same artists. The speakers could do it in their sleep.',
    ],
  },
  'genre-tourists': {
    title: 'Genre Tourists',
    emoji: '🧭',
    lines: [
      'Wildly varied queuing. Whoever is holding the aux, nobody knows what comes next.',
      'This office has never met a genre it did not want to visit. Passports at the ready.',
      'From one end of the record shop to the other. Whiplash, but make it musical.',
    ],
  },
  'steady-groove': {
    title: 'The Steady Groove',
    emoji: '🎧',
    lines: [
      'Not too varied, not too samey. A well-balanced office, annoyingly.',
      'You are the Goldilocks of queues: not too wild, not too predictable.',
      'A reliable, smooth, perfectly pleasant groove. Nobody is complaining. Nobody is dancing either.',
    ],
  },
};

// ── Awards ────────────────────────────────────────────────────────────────────────────────────────────────────

export type AwardId = 'earworm' | 'earlyBird' | 'nightOwl' | 'longestTrack' | 'shortestTrack' | 'mostExplicit';

export interface AwardFacts {
  who: string;
  /** The award's own figure, formatted ("8am", "11 min 2 s", "62%", "14 times"). */
  figure: string;
  trackName?: string;
  artist?: string;
}

export interface AwardCopy {
  title: string;
  emoji: string;
  /** What the award is for. */
  rule: string;
  lines: ((f: AwardFacts) => string)[];
}

export const AWARDS: Record<AwardId, AwardCopy> = {
  earworm: {
    title: 'The Earworm',
    emoji: '🪱',
    rule: 'The most re-queued track of the year',
    lines: [
      (f) => `Queued ${f.figure}, and ${f.who} did most of it. Seek help, or at least a second song.`,
      (f) => `${f.figure}. ${f.who} is the main culprit, and has never once said sorry.`,
      (f) => `This office could not stop playing it (${f.figure}). ${f.who} led the charge.`,
    ],
  },
  earlyBird: {
    title: 'The Early Bird',
    emoji: '🐦',
    rule: 'Earliest typical queuing time',
    lines: [
      (f) => `${f.who} typically queues around ${f.figure}. The rest of us are still finding our keys.`,
      (f) => `Typical queue time: ${f.figure}. ${f.who} is on a different clock, and a better coffee.`,
      (f) => `${f.who} gets the first song in around ${f.figure}. The speakers appreciate the company.`,
    ],
  },
  nightOwl: {
    title: 'The Night Owl',
    emoji: '🦉',
    rule: 'Latest typical queuing time',
    lines: [
      (f) => `${f.who} typically queues around ${f.figure}. A bold use of the office jukebox.`,
      (f) => `Typical queue time: ${f.figure}. ${f.who} is either dedicated or has lost track of the hour.`,
      (f) => `${f.who} keeps the music going until about ${f.figure}. The cleaners have notes.`,
    ],
  },
  longestTrack: {
    title: 'The Marathon',
    emoji: '🏃',
    rule: 'The longest track queued this year',
    lines: [
      (f) => `${f.figure}. ${f.who} queued it first. Everyone else just had to sit through it.`,
      (f) => `${f.figure} of it. ${f.who} brought a whole afternoon with them.`,
      (f) => `At ${f.figure} that is less a song and more a lifestyle. Thanks for that, ${f.who}.`,
    ],
  },
  shortestTrack: {
    title: 'The Sprint',
    emoji: '⚡',
    rule: 'The shortest track queued this year',
    lines: [
      (f) => `Over in ${f.figure}. ${f.who} queued it. Blink and you missed it.`,
      (f) => `${f.figure}. That is the whole song. ${f.who} knows how to get to the point.`,
      (f) => `It lasts ${f.figure}. ${f.who} clearly had somewhere to be.`,
    ],
  },
  mostExplicit: {
    title: 'The Potty Mouth',
    emoji: '🤬',
    rule: 'Highest share of explicit tracks queued',
    lines: [
      (f) =>
        `${f.figure} of ${f.who}'s queued tracks carry the little E. We are not saying it is a problem. We are saying it is noted.`,
      (f) => `${f.who}: ${f.figure} explicit. Headphones are available in the stationery cupboard.`,
      (f) => `${f.figure} of ${f.who}'s queue came with a warning label. Please do not play it near the client.`,
    ],
  },
};

// ── Quiz ──────────────────────────────────────────────────────────────────────────────────────────────────────

export const QUIZ_PROMPTS = ['Who queued this the most?', 'Whose fault is this song?', 'Who is behind this one?'];
export const QUIZ_RIGHT = [
  'Spot on. You know your colleagues far too well.',
  'Correct! A detective with a Sonos app.',
  'Yes! Frankly, a bit worrying how quickly you got that.',
];
/** {who} is the real answer. */
export const QUIZ_WRONG = [
  'Not quite. It was {who}. They are not sorry.',
  'Nope, that one was {who}. Better luck on the next song.',
  'Wrong, but in your defence, {who} does hide it well.',
];

// ── Other office cards ────────────────────────────────────────────────────────────────────────────────────────

export const TOTALS_LINES = [
  'That is a lot of songs. The speakers want a pay rise.',
  'A staggering amount of music for a place that mostly does spreadsheets.',
  'And you all said you were too busy for music.',
];
export const FIRST_SONG_LINES = [
  'The year kicked off with this. No pressure on the rest of you.',
  'It all began here. Blame them.',
  'The very first song of the year. A bold way to start.',
];
export const TOP_TRACKS_LINES = [
  'The ones you could not leave alone.',
  'On repeat, on purpose.',
  'The office anthems, whether we like it or not.',
];
export const TOP_ARTISTS_LINES = [
  'The artists who paid your rent in plays.',
  'Your most-queued names. No surprises, mostly.',
  'Basically, the house band.',
];
export const TOP_ALBUMS_LINES = [
  'Albums you pressed play on and meant it.',
  'Full-length commitments. Brave.',
  'Whole albums, no skipping. Allegedly.',
];
export const BUSIEST_LINES = [
  'The queue peaks here. Mark it in the diary.',
  'This is when the office cannot help itself.',
  'Prime time. Everyone suddenly has opinions.',
];
export const MONTHS_LINES = [
  'Month by month, who ruled the queue.',
  'Your year, one top artist at a time.',
  'The soundtrack changes, the obsession does not.',
];
export const INTRODUCED_LINES = [
  'These artists reached the office through one brave person. Others followed.',
  'Trendsetters, or bad influences. You decide.',
  'First to queue, first to be copied.',
];
export const QUEUEDLE_LINES = [
  'The office game, in numbers.',
  'Queuedle: where bragging rights are earned.',
  'A year of guessing. Some of it was even right.',
];

// ── Retro office jokes (office cards) ─────────────────────────────────────────────────────────────────────────
// A British office parody about music habits only. Each card picks one by seed.

export const OFFICE_JOKES = {
  totals: [
    'Printed on recycled tunes.',
    'Please retain this receipt for your records. Nobody will ask.',
    'Thank you for shopping the queue.',
  ],
  firstSong: [
    'First in, last to be thanked.',
    'Beat the cleaners to the speakers.',
    'Clocked in before the kettle had boiled.',
  ],
  topTracks: [
    'All delays are due to someone changing the track.',
    'Please keep your belongings, and your opinions, with you.',
    'This service is operated by the same three people.',
  ],
  topArtists: [
    'Please do not remove from the wall. Again.',
    'Sticky notes: the only way this office agrees on anything.',
    'Nobody asked for a vote. They got one anyway.',
  ],
  topAlbums: ['Filed under: do not touch.', 'Awaiting action since March.', 'Filed, then immediately played again.'],
  busiest: [
    'This meeting could have been a playlist.',
    'Room booked by everyone, all at once.',
    'Agenda: one more song, then back to work.',
  ],
  months: [
    'Holiday requests were mostly for the speakers.',
    'Wall planner last updated by nobody.',
    'The 4pm slump is not a bank holiday.',
  ],
  introduced: [
    'Induction complete. Fire exits are marked.',
    'Please make them feel welcome. Or at least tolerable.',
    'Lanyards are in the top drawer. Taste is not.',
  ],
  label: [
    'Display in a communal area. Do not read twice.',
    'Motivational, in the way a Monday is.',
    'Framed by the facilities team.',
  ],
} as const;

/** The small print at the foot of the office-label poster. */
export const POSTER_MOTTOS = [
  'TEAMWORK: because someone has to pick the next one.',
  'SYNERGY: several people disagreeing in the same room.',
  'VISION: seeing the queue and adding to it anyway.',
] as const;
