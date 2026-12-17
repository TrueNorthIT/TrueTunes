import { UserAvatar } from '../../common/UserAvatar';
import { useUsers } from '../../../hooks/useUsers';
import styles from './PersonAvatar.module.css';

/** The profile picture for a name, from the same user list Home and the leaderboard read (shared cache). */
function usePersonImage(name: string): string | null {
  const { data: users } = useUsers(true, true);
  return users?.find((u) => u.userId === name)?.imageUrl ?? null;
}

/**
 * The shared UserAvatar with the person's TrueTunes picture, falling back to the initial on their gradient.
 * Every person in Wrapped goes through this so none is left as a bare initials circle.
 */
export function PersonAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <UserAvatar
      name={name}
      imageUrl={usePersonImage(name)}
      className={[styles.person, className].filter(Boolean).join(' ')}
    />
  );
}
