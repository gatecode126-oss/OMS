import React, { useEffect, useState } from 'react';

// Same dial as the mobile app's home clock (AnalogClock.tsx), shown in India time.
const parts = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const day = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const pad = (n) => String(n).padStart(2, '0');

const Hand = ({ deg, from, to, width, color = '#FFFFFF' }) => (
  <line x1="50" y1={from} x2="50" y2={to} stroke={color} strokeWidth={width} strokeLinecap="round"
    style={{ transform: `rotate(${deg}deg)`, transformOrigin: '50px 50px', transition: 'transform 1s linear' }} />
);

const LiveClock = () => {
  // null until mounted, so server and browser markup match
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (!now) return null;

  const p = Object.fromEntries(parts.formatToParts(now).map(x => [x.type, Number(x.value)]));
  const seconds = p.hour * 3600 + p.minute * 60 + p.second; // ever-growing angle, so hands never spin backwards
  const time = `${pad(p.hour % 12 || 12)}:${pad(p.minute)}`;
  const ampm = p.hour < 12 ? 'AM' : 'PM';

  return (
    <div className="live-clock">
      <div>
        <div className="live-clock-date">{day.format(now)}</div>
        <div className="live-clock-time" role="timer" aria-label={`${time} ${ampm}`}>
          {time}<span>{pad(p.second)}</span>
        </div>
        <div className="live-clock-date">{ampm} · India time</div>
      </div>
      <div className="live-clock-dial" aria-hidden="true">
        <svg viewBox="0 0 100 100" width="88" height="88">
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1="50" y1="6" x2="50" y2={i % 3 ? 12 : 18} stroke="#FFFFFF" strokeOpacity={i % 3 ? 0.45 : 1} strokeWidth="1.4" strokeLinecap="round" transform={`rotate(${i * 30} 50 50)`} />
          ))}
          <Hand deg={seconds / 120} from={53} to={27} width={3.4} />
          <Hand deg={seconds / 10} from={55} to={15} width={2.4} />
          <Hand deg={seconds * 6} from={58} to={12} width={1.1} color="#F2D675" />
          <circle cx="50" cy="50" r="2.6" fill="#F2D675" />
        </svg>
      </div>
    </div>
  );
};

export default LiveClock;
