import { type ReactElement } from 'react';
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

export function Scoresheet({ lane, name, rolls }: ScoresheetProps): ReactElement {
  const frames: FrameEntry[] = sheet(rolls);
  const totalScore: number = score(rolls);
  const potentialScore: number = remainingPotential(rolls);

  return (
    <div className="scoresheet">
      <div className="ss-lane">{lane}</div>
      <div className="ss-name">{name}</div>

      <div className="ss-frames">
        {frames.map((frame: FrameEntry, idx: number): ReactElement => {
          const tenthFrame = idx === 9;
          const slots: string[] = tenthFrame
            ? [frame.marks[0] ?? '', frame.marks[1] ?? '', frame.marks[2] ?? '']
            : [frame.marks[0] ?? '', frame.marks[1] ?? ''];

          return (
            <div
              key={idx}
              className={`ss-frame ${tenthFrame ? 'ss-frame-10' : ''}`}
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