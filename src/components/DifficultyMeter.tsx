import { DifficultyBreakdown } from './DifficultyBreakdown';

interface Props {
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  totalEasy: number;
  totalMedium: number;
  totalHard: number;
}

/** Easy / medium / hard rows for the dashboard cards. */
export function DifficultyMeter({ easySolved, mediumSolved, hardSolved, totalEasy, totalMedium, totalHard }: Props) {
  return (
    <DifficultyBreakdown
      caption={false}
      rows={[
        { label: 'Easy', solved: easySolved, total: totalEasy, color: 'var(--difficulty-easy)' },
        { label: 'Medium', solved: mediumSolved, total: totalMedium, color: 'var(--difficulty-medium)' },
        { label: 'Hard', solved: hardSolved, total: totalHard, color: 'var(--difficulty-hard)' },
      ]}
    />
  );
}
