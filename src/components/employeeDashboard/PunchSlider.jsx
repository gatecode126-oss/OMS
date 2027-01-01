import React, { useEffect, useRef, useState } from 'react';
import { ChevronsRight, Check } from 'lucide-react';
import { usePunch, openPunch } from './modals/MarkAttendanceModal';

// Drag the knob to the end to punch. A short drag springs back and sends nothing.
// Keyboard (Enter/Space on the knob) calls onKeyboard, which opens the full form instead.
const PunchSlider = ({ label, done, busy, out, onConfirm, onKeyboard }) => {
  const trackRef = useRef(null);
  const startRef = useRef(null);
  const [x, setX] = useState(0);
  const max = () => trackRef.current.clientWidth - 56; // knob 48 + 4px each side
  const locked = done || busy;

  const down = (e) => {
    if (locked) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startRef.current = e.clientX;
  };
  const move = (e) => {
    if (startRef.current === null) return;
    setX(Math.min(max(), Math.max(0, e.clientX - startRef.current)));
  };
  const up = async (e) => {
    if (startRef.current === null) return;
    const travelled = e.clientX - startRef.current;
    startRef.current = null;
    if (e.type !== 'pointerup' || travelled < max() * 0.9) { setX(0); return; }
    setX(max());
    await onConfirm();
    setX(0);
  };

  return (
    <div ref={trackRef} className={`punch-slider${out ? ' is-out' : ''}${done ? ' is-done' : ''}`}>
      <span className="punch-slider-label" aria-live="polite">{busy ? 'Saving…' : label}</span>
      <button
        type="button"
        className="punch-slider-knob"
        style={{ transform: `translateX(${x}px)`, transition: startRef.current === null ? 'transform 0.25s ease' : 'none' }}
        aria-label={label}
        disabled={locked}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={(e) => { if (e.detail === 0) onKeyboard(); }}
      >
        {done ? <Check size={22} /> : <ChevronsRight size={22} />}
      </button>
    </div>
  );
};

// Work location + slider, shared by the dashboard widget and the Attendance page.
export const PunchRow = ({ record: rawRecord = {}, user = {}, onKeyboard, onDone }) => {
  const record = openPunch(rawRecord);
  const { punch, saving } = usePunch(record, user);
  const [workMode, setWorkMode] = useState('WFO');
  const punchedIn = !!record.punchIn && !record.punchOut;
  const done = !!record.punchIn && !!record.punchOut;
  useEffect(() => { if (record.workMode) setWorkMode(record.workMode); }, [record.workMode]);

  return (
    <div className="punch-row">
      <select aria-label="Work location" value={workMode} onChange={(e) => setWorkMode(e.target.value)} disabled={done}>
        <option value="WFO">WFO</option>
        <option value="WFH">WFH</option>
        <option value="Hybrid">Hybrid</option>
      </select>
      <PunchSlider
        label={done ? 'Punched out for today' : punchedIn ? 'Slide to punch out' : 'Slide to punch in'}
        out={punchedIn}
        done={done}
        busy={saving}
        onConfirm={async () => { if (await punch(punchedIn ? 'out' : 'in', workMode)) onDone?.(); }}
        onKeyboard={onKeyboard}
      />
    </div>
  );
};

export default PunchSlider;
