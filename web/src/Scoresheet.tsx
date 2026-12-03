import { maxScore, sheet } from '../../src/scoresheet/scoresheet';

type ScoresheetProps = {
  lane: number;
  name: string;
  rolls: number[];
};

export function Scoresheet({ lane, name, rolls }: ScoresheetProps) {
  const frames = sheet(rolls);
  const max = maxScore(rolls);
  const totals = frames
    .map((f) => f.total)
    .filter((t): t is number => t !== null);
  const runningTotal = totals.length > 0 ? totals[totals.length - 1] : 0;

  return (
    <div className="scoresheet-row">
      <div className="lane">{lane}</div>
      <div className="player-name">{name}</div>
      <div className="frames">
        {frames.map((frame, index) => {
          const isTenth = index === 9;
          const slots = isTenth ? 3 : 2;
          return (
            <div key={index} className="frame">
              <div className="frame-header">{index + 1}</div>
              <div className="marks">
                {Array.from({ length: slots }, (_, slotIndex) => (
                  <span key={slotIndex} className="mark-box">
                    {frame.marks[slotIndex] ?? ''}
                  </span>
                ))}
              </div>
              <div className="frame-total">{frame.total ?? ''}</div>
            </div>
          );
        })}
      </div>
      <div className="summary-box">
        <div className="summary-header">Total Score</div>
        <div className="summary-value">{runningTotal}</div>
      </div>
      <div className="summary-box">
        <div className="summary-header">Max Score</div>
        <div className="summary-value">{max}</div>
      </div>
    </div>
  );
}