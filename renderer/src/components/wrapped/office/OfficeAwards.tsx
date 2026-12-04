import { useContext, useState } from 'react';
import { PersonName } from '../../common/PersonName';
import { ArtThumb } from '../primitives/ArtThumb';
import { Burst } from '../primitives/Burst';
import { CardShell } from '../primitives/CardShell';
import { CountUp } from '../primitives/CountUp';
import { PersonAvatar } from '../primitives/PersonAvatar';
import { pick } from '../primitives/copyUtils';
import { durationLabel, formatCount, hourLabel } from '../primitives/format';
import { useReducedMotion } from '../primitives/useReducedMotion';
import { Laminated, Stamp } from '../retro';
import {
  AWARD_PROPS,
  BOARD_CHAMPION_LINES,
  BOARD_NO_CHAMPION,
  BOARD_SUB,
  BOARD_TITLE,
  CERT_FOOT,
  CERT_HEAD,
  SURVEY_FOOT,
  SURVEY_FORM,
  SURVEY_INSTRUCTION,
  SURVEY_RIGHT,
  SURVEY_TITLE,
  SURVEY_WRONG,
} from '../officeAwardsCopy';
import { AWARDS, QUIZ_PROMPTS, QUIZ_RIGHT, QUIZ_WRONG, type AwardId } from '../wrappedCopy';
import { QuizAnswers } from './quizAnswers';
import p from '../primitives/primitives.module.css';
import styles from './officeAwards.module.css';

// ── Awards: the "Employee of the Month" certificate ───────────────────────────────────────────────────────────

export function awardFigure(id: AwardId, a: PersonAward): string {
  switch (id) {
    case 'earworm':
      return `${a.track?.count ?? a.value} times`;
    case 'earlyBird':
    case 'nightOwl':
      return hourLabel(Math.round(a.value));
    case 'longestTrack':
    case 'shortestTrack':
      return durationLabel(a.value);
    case 'mostExplicit':
      return `${Math.round(a.value)}%`;
  }
}

/** The award's office prop. Decoration around a visible figure: the shapes are aria-hidden, the words are not. */
function Prop({
  id,
  figure,
  active,
  reducedMotion,
}: {
  id: AwardId;
  figure: string;
  active: boolean;
  reducedMotion: boolean;
}) {
  const prop = AWARD_PROPS[id];
  const play = active && !reducedMotion;
  return (
    <figure className={styles.prop} data-kind={id} data-play={play ? 'true' : undefined}>
      <div className={styles.propArt} aria-hidden="true">
        {id === 'earworm' && (
          <span className={styles.radio}>
            <span className={styles.dial} />
            <span className={styles.speaker} />
            <span className={styles.stickyNote}>STUCK</span>
          </span>
        )}
        {id === 'earlyBird' && (
          <span className={styles.timeCard}>
            <span className={styles.cardLines} />
            <span className={styles.inked}>IN {figure}</span>
          </span>
        )}
        {id === 'nightOwl' && (
          <span className={styles.signSheet}>
            <span className={styles.cardLines} />
            <span className={styles.inked}>OUT {figure}</span>
            <span className={styles.scrawl} />
          </span>
        )}
        {id === 'longestTrack' && (
          <span className={styles.invite}>
            <span className={styles.inviteBar} />
            <span className={styles.cardLines} />
            <span className={styles.inked}>{figure}</span>
          </span>
        )}
        {id === 'shortestTrack' && (
          <span className={styles.drill}>
            <span className={styles.drillBell} />
            <span className={styles.inked}>{figure}</span>
          </span>
        )}
        {id === 'mostExplicit' && (
          <span className={styles.jar}>
            <span className={`${styles.coin} ${styles.coin0}`} />
            <span className={`${styles.coin} ${styles.coin1}`} />
            <span className={`${styles.coin} ${styles.coin2}`} />
            <span className={styles.jarGlass} />
            <span className={styles.jarLid} />
          </span>
        )}
      </div>
      <figcaption className={styles.propCaption}>
        <span className={styles.propTitle}>{prop.propTitle}</span>
        <span className={styles.propJoke}>{prop.propJoke}</span>
      </figcaption>
    </figure>
  );
}

export function AwardCard({
  id,
  award,
  seed,
  active,
}: {
  id: AwardId;
  award: PersonAward;
  seed: string;
  active: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const copy = AWARDS[id];
  const prop = AWARD_PROPS[id];
  const figure = awardFigure(id, award);
  const line = pick(
    copy.lines,
    seed
  )({
    who: award.userId,
    figure,
    trackName: award.track?.trackName,
    artist: award.track?.artist,
  });
  const play = active && !reducedMotion;
  return (
    <div className={styles.wrap} data-play={play ? 'true' : undefined}>
      <p className={styles.kicker}>Office awards</p>
      <Laminated active={active} reducedMotion={reducedMotion}>
        <div className={styles.cert}>
          <p className={styles.eom}>
            <span aria-hidden="true">★ </span>
            {CERT_HEAD}
            <span aria-hidden="true"> ★</span>
          </p>
          <h2 className={styles.title}>
            <Stamp tone="red" animate={play}>
              {copy.title}
            </Stamp>
          </h2>
          <p className={styles.citation}>{prop.citation}</p>

          <div className={styles.winner}>
            <span className={styles.photo}>
              <PersonAvatar name={award.userId} className={`${p.avatar} ${styles.photoAvatar}`} />
            </span>
            <span className={styles.winnerName}>
              <PersonName name={award.userId} />
            </span>
            <span className={styles.seal} aria-hidden="true">
              <span className={styles.sealStar}>★</span>
              <span className={styles.sealText}>Winner</span>
            </span>
          </div>

          {award.track && (
            <div className={styles.track}>
              <ArtThumb imageUrl={award.track.imageUrl} />
              <span className={styles.trackText}>
                <span className={styles.trackName}>{award.track.trackName}</span>
                <span className={styles.trackArtist}>{award.track.artist}</span>
              </span>
            </div>
          )}

          <Prop id={id} figure={figure} active={active} reducedMotion={reducedMotion} />

          <p className={styles.roast}>{line}</p>
          <p className={styles.foot}>{CERT_FOOT}</p>
        </div>
      </Laminated>
      <Burst fire={active && !reducedMotion} seed={id} count={14} />
    </div>
  );
}

// ── Quiz: the staff survey ────────────────────────────────────────────────────────────────────────────────────

export function QuizCard({
  id,
  question,
  seed,
  active,
}: {
  id: string;
  question: QuizQuestion;
  seed: string;
  active: boolean;
}) {
  const shared = useContext(QuizAnswers);
  const reducedMotion = useReducedMotion();
  const [local, setLocal] = useState<string | null>(null);
  const picked = shared?.answers[id] ?? local;
  const right = picked != null && picked === question.answer;
  const choose = (c: string) => {
    if (picked != null) return;
    setLocal(c);
    shared?.set(id, c);
  };
  const verdict = right
    ? `${pick(QUIZ_RIGHT, `${seed}${id}`)} (${question.answer} it was.)`
    : picked != null
      ? pick(QUIZ_WRONG, `${seed}${id}`).replace('{who}', question.answer)
      : '';
  return (
    <CardShell kicker="Staff survey" heading={pick(QUIZ_PROMPTS, seed)} centered>
      <div className={styles.survey}>
        <div className={styles.surveyHead}>
          <span className={styles.surveyTitle}>{SURVEY_TITLE}</span>
          <span className={styles.surveyForm}>{SURVEY_FORM}</span>
        </div>
        <div className={styles.surveyTrack}>
          <ArtThumb imageUrl={question.track.imageUrl} />
          <span className={styles.trackText}>
            <span className={styles.trackName}>{question.track.trackName}</span>
            <span className={styles.trackArtist}>{question.track.artist}</span>
          </span>
        </div>
        <p className={styles.instruction}>{SURVEY_INSTRUCTION}</p>
        <div className={styles.choices} role="group" aria-label="Pick who queued it">
          {question.choices.map((c) => {
            const isAnswer = picked != null && c === question.answer;
            const isMiss = picked === c && c !== question.answer;
            const state = isAnswer ? styles.right : isMiss ? styles.wrong : picked != null ? styles.rest : '';
            return (
              <button
                key={c}
                type="button"
                className={`${styles.choice} ${state}`}
                disabled={picked != null}
                aria-pressed={picked === c}
                onClick={() => choose(c)}
              >
                <span className={styles.box} aria-hidden="true">
                  {isAnswer ? '✓' : isMiss ? '✗' : ''}
                </span>
                <PersonAvatar name={c} className={`${p.avatar} ${styles.choiceAvatar}`} />
                <span className={styles.choiceName}>{c}</span>
              </button>
            );
          })}
        </div>
        {picked != null && (
          <div className={styles.result} role="status" data-right={right ? 'true' : 'false'}>
            <span className={styles.stampWrap}>
              <Stamp tone="red" animate={!reducedMotion}>
                {right ? SURVEY_RIGHT : SURVEY_WRONG}
              </Stamp>
            </span>
            <span className={styles.verdict}>{verdict}</span>
          </div>
        )}
        <p className={styles.surveyFoot}>{picked != null ? SURVEY_FOOT : ' '}</p>
        <Burst fire={right && active && !reducedMotion} seed={id} count={14} />
      </div>
    </CardShell>
  );
}

// ── Queuedle: the results board ───────────────────────────────────────────────────────────────────────────────

const ROSETTE_PLEATS = Array.from({ length: 16 }, (_, i) => (i * 360) / 16);

/** The prize rosette: a scalloped ring in one red, a gold centre with "1st", two notched ribbon tails hanging symmetrically. Decoration. */
function Rosette() {
  return (
    <svg className={styles.rosette} viewBox="0 0 88 116" aria-hidden="true" focusable="false">
      <polygon className={styles.rosetteTail} points="26,56 44,56 44,112 35,104 26,112" transform="rotate(8 44 56)" />
      <polygon className={styles.rosetteTail} points="44,56 62,56 62,112 53,104 44,112" transform="rotate(-8 44 56)" />
      <g className={styles.rosetteRing}>
        {ROSETTE_PLEATS.map((deg) => (
          <circle key={deg} cx="44" cy="12" r="9" transform={`rotate(${deg} 44 44)`} />
        ))}
        <circle cx="44" cy="44" r="32" />
      </g>
      <circle className={styles.rosetteGold} cx="44" cy="44" r="21" />
      <text className={styles.rosetteText} x="44" y="51" textAnchor="middle" fontSize="18">
        1st
      </text>
    </svg>
  );
}

export function QueuedleCard({
  q,
  seed,
  active,
  reducedMotion,
}: {
  q: QueuedleSummary;
  seed: string;
  active: boolean;
  reducedMotion: boolean;
}) {
  const play = active && !reducedMotion;
  const champ = q.champion;
  return (
    <CardShell kicker="Queuedle" heading="The Queuedle year" sub={BOARD_SUB} centered>
      <div className={styles.board} data-play={play ? 'true' : undefined}>
        <p className={styles.boardTitle}>{BOARD_TITLE}</p>
        <div className={styles.boardStats}>
          <span className={styles.boardStat}>
            <span className={styles.boardValue}>
              <CountUp value={q.games} active={active} reducedMotion={reducedMotion} />
            </span>
            <span className={styles.boardLabel}>games played</span>
          </span>
          <span className={styles.boardStat}>
            <span className={styles.boardValue}>{formatCount(q.players)}</span>
            <span className={styles.boardLabel}>players</span>
          </span>
        </div>
        {champ ? (
          <div className={styles.podium}>
            <div className={styles.champion}>
              <Rosette />
              <PersonAvatar name={champ.userName} className={`${p.avatar} ${styles.championAvatar}`} />
              <p className={styles.championName}>
                <PersonName name={champ.userName} />
              </p>
              <p className={styles.championLine}>
                averaging {Math.round(champ.avg)} over {formatCount(champ.games)} games
              </p>
              <p className={styles.championLine}>{pick(BOARD_CHAMPION_LINES, seed)}</p>
            </div>
            <div className={styles.steps} aria-hidden="true">
              <span className={`${styles.step} ${styles.step2}`}>2nd</span>
              <span className={`${styles.step} ${styles.step1}`}>1st</span>
              <span className={`${styles.step} ${styles.step3}`}>3rd</span>
            </div>
          </div>
        ) : (
          <p className={styles.noChamp}>{BOARD_NO_CHAMPION}</p>
        )}
        <Burst fire={play && !!champ} seed="queuedle" count={16} />
      </div>
    </CardShell>
  );
}
