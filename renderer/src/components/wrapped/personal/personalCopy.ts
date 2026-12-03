// Copy for the personal ("Your 2026") Wrapped cards. Cheeky, but only ever about queuing habits.
// Every export that takes a `seed` returns one variant chosen deterministically (seed = userId + card id).

import { pick } from '../primitives/copyUtils';

export interface LabelInfo {
  emoji: string;
  title: string;
  /** Short line for the summary card and the PNG. */
  tagline: string;
  teasers: readonly string[];
  blurbs: readonly string[];
}

export const PERSON_LABELS: Record<PersonLabelId, LabelInfo> = {
  loyalist: {
    emoji: '🔁',
    title: 'The Loyalist',
    tagline: 'Loyal to a fault',
    teasers: ['Drumroll, please...', 'Your queuer type is...', 'Ready for the verdict?'],
    blurbs: [
      'You know what you like and you like what you know. Your top artists have a loyalty card.',
      "Variety? Never heard of her. You'd rather wear out a favourite than meet a stranger.",
      "Same artists, different day. It's not a rut, it's a very well-maintained groove.",
    ],
  },
  explorer: {
    emoji: '🧭',
    title: 'The Explorer',
    tagline: 'Never the same artist twice',
    teasers: ['Drumroll, please...', 'Your queuer type is...', 'Ready for the verdict?'],
    blurbs: [
      'Always a new artist, never the same twice. The speakers cannot keep up and neither can anyone else.',
      "You queue like you're collecting stamps. Half of these artists have never been heard in this building before.",
      "Adventurous. Or unable to settle. We'll go with adventurous.",
    ],
  },
  'all-rounder': {
    emoji: '⚖️',
    title: 'The All-Rounder',
    tagline: 'Annoyingly balanced',
    teasers: ['Drumroll, please...', 'Your queuer type is...', 'Ready for the verdict?'],
    blurbs: [
      'A bit of the familiar, a bit of the new. Annoyingly balanced.',
      'Neither stuck in a rut nor lost in the wilderness. Suspiciously sensible.',
      'Some favourites, some detours. You are the Switzerland of the queue.',
    ],
  },
};

export const labelInfo = (id: PersonLabelId): LabelInfo => PERSON_LABELS[id];

export const labelTeaser = (id: PersonLabelId, seed: string) => pick(PERSON_LABELS[id].teasers, `${seed}:teaser`);
export const labelBlurb = (id: PersonLabelId, seed: string) => pick(PERSON_LABELS[id].blurbs, `${seed}:blurb`);

/** One line under the totals: tone depends on where they finished. */
export function totalsSub(seed: string, rank: number, of: number): string {
  if (of <= 1) return pick(['The only one on the board. Winning by default is still winning.', 'Sole queuer standing. Lonely at the top, but the music is great.'], seed);
  if (rank === 1)
    return pick(
      [
        'Top of the pile. The speakers answer to you now, and everyone else is just visiting.',
        "Number one. We'd say share the aux, but you clearly don't.",
        'First place. Modest about it? Absolutely not, and the queue knows.',
      ],
      seed
    );
  if (rank === of)
    return pick(
      [
        'Last place, but you turned up. The speakers barely noticed.',
        "Bottom of the table. Quality over quantity, we're sure.",
        'Officially last. The jukebox is patiently waiting for you to find your voice.',
      ],
      seed
    );
  if (rank <= Math.ceil(of / 3))
    return pick(
      [
        'Comfortably near the top. Podium-adjacent and proud of it.',
        'Properly busy. Your finger has done more shifts than the kettle.',
        'High up the table and not remotely sorry about it.',
      ],
      seed
    );
  return pick(
    [
      'Right in the middle: reliable, steady, perfectly British.',
      'Neither the loudest nor the quietest. The Goldilocks of the queue.',
      'Solid mid-table. Nobody has complained, which is the highest praise we offer.',
    ],
    seed
  );
}

export function topTracksSub(seed: string, topCount: number, topTitle: string): string {
  if (topCount >= 10)
    return pick(
      [
        `Your number one went in ${topCount} times. That's not taste, that's commitment.`,
        `${topCount} queues for "${topTitle}". We're not judging. We're a little bit judging.`,
        `"${topTitle}", ${topCount} times. The speakers could play it in their sleep.`,
      ],
      seed
    );
  return pick(
    [
      'Five songs that defined your year. The rest were warm-up acts.',
      'Your greatest hits, as chosen by your own index finger.',
      'If your queue were a gig, this would be the setlist. Encore: the same again.',
    ],
    seed
  );
}

export function topArtistsSub(seed: string, topCount: number, topName: string): string {
  if (topCount >= 40)
    return pick(
      [
        `${topName}, ${topCount} times. Have you considered a fan club?`,
        `${topCount} queues of ${topName}. They should be sending you commission.`,
        `${topName} got ${topCount} of your queues. Hope they sent a thank-you card.`,
      ],
      seed
    );
  return pick(
    [
      'The artists who got the most of your finger.',
      'These five are basically flatmates by now.',
      'Your top artists. The rest of the catalogue is feeling a bit left out.',
    ],
    seed
  );
}

export function requeuedSub(seed: string, count: number): string {
  return pick(
    [
      `You queued it ${count} times. The speakers hum it unprompted now.`,
      `Once is a choice. ${count} times is a lifestyle.`,
      `${count} goes. Was it good the first time? Evidently, and the next ${count - 1}.`,
    ],
    seed
  );
}

export function introducedSub(seed: string): string {
  return pick(
    [
      'Nobody here had queued them until you did. Now the whole office cannot stop.',
      "Trendsetter, or just first to press the button. Either way, it counts.",
      'You played them first and everyone else followed. Taste-maker. Or sheep-herder.',
    ],
    seed
  );
}

export function monthsSub(seed: string): string {
  return pick(
    [
      'Your top artist, month by month. Some months you had a type; others you were just flicking through.',
      'A year in the lives of your speakers. Notice any patterns? We have.',
      'Your monthly obsession, in order. Seasonal, like a Christmas jumper.',
    ],
    seed
  );
}

export function twinSub(seed: string, name: string, shared: number): string {
  return pick(
    [
      `${name} queues a lot like you. Somewhere, a speaker is very confused about which of you is which.`,
      `You and ${name} share ${shared} of your top artists. Go for a coffee, you'll get on.`,
      `Separated at birth, reunited by the aux cord. Say hello to ${name}.`,
    ],
    seed
  );
}

export function queuedleSub(seed: string, rank: number | null): string {
  if (rank === 1)
    return pick(['Top of the Queuedle table. Insufferable, frankly.', 'The Queuedle champion, and not shy about it.'], seed);
  return pick(
    [
      "The office's favourite way to procrastinate, and you're rather good at it.",
      'That is a lot of guessing songs for someone with a job.',
      'You know your tunes. Or you know the answers. We will not ask.',
    ],
    seed
  );
}

export function notEnoughCopy(seed: string, minQueues: number | null): { heading: string; sub: string } {
  const need = minQueues != null ? `${minQueues} queues` : 'a few more queues';
  return {
    heading: 'Not enough queues yet',
    sub: pick(
      [
        `You need ${need} to unlock your own Wrapped, and the jukebox has barely heard from you. Go on, queue something.`,
        `Your Wrapped is shy until you've queued ${need}. Do the speakers a favour.`,
        `${need[0].toUpperCase()}${need.slice(1)} and your year in review appears. Until then, enjoy the office stats.`,
      ],
      seed
    ),
  };
}

/** The line the summary card and PNG show under the name. */
export function personalTagline(label: PersonLabelId | null, rank: number, of: number): string {
  if (of > 1 && rank === 1) return 'Queue champion';
  return label ? PERSON_LABELS[label].tagline : 'Part of the soundtrack';
}
