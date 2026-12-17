import { type ReactElement, useMemo } from 'react';
import { score } from '../../src/bowling/bowling.ts';
import {
  remainingPotential,
  sheet,
  type FrameEntry,
  type Roll,
} from '../../src/scoresheet/scoresheet.ts';
import './scoresheet.css';

interface ScoresheetProps {
  lane: number;
  name: string;
  rolls: Roll[];
}

function getFrameSlots(frame: FrameEntry, isTenthFrame: boolean): string[] {
  const first = frame.marks[0] ?? '';
  const second = frame.marks[1] ?? '';

  if (isTenthFrame) {
    return [first, second, frame.marks[2] ?? ''];
  }

  return [first, second];
}

export function Scoresheet({ lane, name, rolls }: ScoresheetProps): ReactElement {
  const frames: FrameEntry[] = useMemo(() => sheet(rolls), [rolls]);
  const totalScore: number = useMemo(() => score(rolls), [rolls]);
  const potentialScore: number = useMemo(
    () => remainingPotential(rolls),
    [rolls],
  );

  return (
    <div
      className="scoresheet"
      role="region"
      aria-label={`Lane ${lane} scoresheet for ${name}`}
    >
      <div className="ss-lane">{lane}</div>
      <div className="ss-name">{name}</div>

      <div className="ss-frames">
        {frames.map((frame: FrameEntry, idx: number): ReactElement => {
          const isTenthFrame = idx === 9;
          const slots: string[] = getFrameSlots(frame, isTenthFrame);

          return (
            <div
              key={idx}
              className={`ss-frame ${isTenthFrame ? 'ss-frame-10' : ''}`}
              aria-label={`Frame ${idx + 1}`}
            >
              <div className="ss-frame-num">{idx + 1}</div>
              <div className="ss-marks">
                {slots.map((mark, slotIdx): ReactElement => (
                  <div key={slotIdx} className="ss-mark">
                    {mark}
                  </div>
                ))}
              </div>
              <div className="ss-frame-total">{frame.total ?? ''}</div>
            </div>
          );
        })}
      </div>

      <div className="ss-summary">
        <div className="ss-summary-header ss-total-header">Total score</div>
        <div className="ss-summary-value ss-total-value">{totalScore}</div>
      </div>
      <div className="ss-summary">
        <div className="ss-summary-header">Max score</div>
        <div className="ss-summary-value">{potentialScore}</div>
      </div>
    </div>
  );
}