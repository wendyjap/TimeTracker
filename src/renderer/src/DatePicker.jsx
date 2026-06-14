import React, { useState, useEffect, useRef } from 'react';
import { pad } from './lib.js';

export function DatePicker({ value, onChange, className }) {
  const [open, setOpen] = useState(false);
  const [viewY, setViewY] = useState(() => value ? +value.slice(0,4) : new Date().getFullYear());
  const [viewM, setViewM] = useState(() => value ? +value.slice(5,7)-1 : new Date().getMonth());
  const trigRef = useRef(null);
  const popRef = useRef(null);
  const [pStyle, setPStyle] = useState({});

  const openPicker = () => {
    if (value) { setViewY(+value.slice(0,4)); setViewM(+value.slice(5,7)-1); }
    const r = trigRef.current.getBoundingClientRect();
    setPStyle({ position:'fixed', top: r.bottom+4, left: r.left, zIndex: 9999 });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (!popRef.current?.contains(e.target) && !trigRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const prevM = () => { if (viewM===0){setViewM(11);setViewY(y=>y-1);}else setViewM(m=>m-1); };
  const nextM = () => { if (viewM===11){setViewM(0);setViewY(y=>y+1);}else setViewM(m=>m+1); };

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${pad(today.getMonth()+1)}-${pad(today.getDate())}`;
  const firstDay = new Date(viewY, viewM, 1).getDay();
  const daysInMo = new Date(viewY, viewM+1, 0).getDate();
  const monthLabel = new Date(viewY, viewM).toLocaleDateString('en-US', { month:'long', year:'numeric' });
  const cells = [...Array(firstDay).fill(null), ...Array.from({length:daysInMo},(_,i)=>i+1)];
  while (cells.length % 7) cells.push(null);
  const fmt = v => v ? new Date(v+'T00:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit',year:'numeric'}) : '—';

  return (
    <div className={'dp-wrap'+(className?' '+className:'')} ref={trigRef}>
      <button className="dp-trigger" type="button" onClick={openPicker}>
        <span>{fmt(value)}</span>
        <svg viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M1 1l5 5 5-5"/></svg>
      </button>
      {open && (
        <div className="dp-popup" style={pStyle} ref={popRef}>
          <div className="dp-head">
            <button className="dp-nav" type="button" onClick={prevM}>‹</button>
            <span className="dp-month">{monthLabel}</span>
            <button className="dp-nav" type="button" onClick={nextM}>›</button>
          </div>
          <div className="dp-grid">
            {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=><span key={d} className="dp-dh">{d}</span>)}
            {cells.map((d,i) => {
              if (!d) return <span key={'e'+i}/>;
              const k = `${viewY}-${pad(viewM+1)}-${pad(d)}`;
              return (
                <button key={k} type="button"
                  className={'dp-day'+(k===value?' sel':'')+(k===todayKey?' tod':'')}
                  onClick={()=>{ onChange(k); setOpen(false); }}>{d}</button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
