import { useNavigate } from 'react-router-dom';
import { useDailyGame, useMyScore } from '../../hooks/useDailyGame';
import { useDisplayName } from '../../hooks/useDisplayName';
import { championLabel, useChampion } from '../../lib/champion';
import { isWrappedSeason } from '../../lib/wrappedSeason';
import { PillButton } from '../common/PillButton';
import { WrappedBanner } from '../common/WrappedBanner';
import styles from './HomeHeader.module.css';

function greeting(name?: string | null): string {
  const h = new Date().getHours();
  const part = h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
  const first = name?.trim().split(/\s+/)[0];
  return first ? `Good ${part}, ${first}` : `Good ${part}`;
}

/** Greeting, today's Queuedle tile, and (in season) the Wrapped banner. */
export function HomeHeader({ currentUserId }: { currentUserId: string | null | undefined }) {
  const navigate = useNavigate();
  const displayName = useDisplayName();
  const { data: todayGame } = useDailyGame();
  const todayGameId = todayGame && 'id' in todayGame ? todayGame.id : null;
  const { data: myScore } = useMyScore(todayGameId, currentUserId);
  // Last week's Queuedle winner is crowned all this week: on the Queuedle card, and on their face when they're in.
  const lastWeekWinner = useChampion();
  const score = myScore?.score;
  const maxScore = todayGame && 'questions' in todayGame ? todayGame.questions.length * 2 : null;

  return (
    <>
      <header className={styles.hero}>
        <h1 className={styles.greeting}>{greeting(displayName)}</h1>
        {todayGameId && (
          <div className={styles.queuedle}>
            <span className={styles.queuedleText}>
              <span className={styles.queuedleLabel}>Queuedle today</span>
              <span className={styles.queuedleState}>
                {score
                  ? `Your score ${score.mainScore + score.bonusScore}${maxScore ? ` / ${maxScore}` : ''}`
                  : 'Not played yet'}
              </span>
              {lastWeekWinner && (
                <span className={styles.queuedleChamp} title={championLabel(lastWeekWinner)}>
                  <span aria-hidden="true">👑 </span>Last week: {lastWeekWinner.userName} · {lastWeekWinner.total} pts
                </span>
              )}
            </span>
            <PillButton variant="primary" morph className={styles.action} onClick={() => void navigate('/queuedle')}>
              {score ? 'View results' : 'Play'}
            </PillButton>
          </div>
        )}
      </header>
      {isWrappedSeason() && <WrappedBanner year={2026} onOpen={() => void navigate('/wrapped')} />}
    </>
  );
}
