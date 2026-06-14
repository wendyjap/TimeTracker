import React, { useState, useEffect, useMemo, useRef } from 'react';
import { I } from './icons.jsx';
import { seed, migrate } from './seed.js';
import { uid, fmtDur, dayKey, dayLabel, entrySecs } from './lib.js';
import { TimerBar, DayGroup, Settings } from './components.jsx';
import { InvoiceModal } from './Invoice.jsx';

export default function App() {
  const [db, setDb] = useState(null); // null until loaded from disk
  const [tab, setTab] = useState('track');
  const [showInvoice, setShowInvoice] = useState(false);
  const [toast, setToast] = useState(null);
  const [now, setNow] = useState(Date.now());
  const loadedRef = useRef(false);

  // ---- load once from main process ----
  useEffect(() => {
    (async () => {
      const data = await window.api.loadData();
      setDb(migrate(data || seed()));
      loadedRef.current = true;
    })();
  }, []);

  // ---- persist (debounced) whenever db changes ----
  useEffect(() => {
    if (!db || !loadedRef.current) return;
    const t = setTimeout(() => {
      window.api.saveData(db);
    }, 300);
    return () => clearTimeout(t);
  }, [db]);

  const running = db ? db.entries.find((e) => e.end === null) : null;

  // tick while a timer runs
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);

  // live window title
  useEffect(() => {
    if (running) {
      const s = entrySecs(running, now);
      document.title = `${fmtDur(s)} · ${running.description || 'Tracking…'}`;
    } else {
      document.title = 'Ticktock';
    }
  }, [running, now]);

  const flash = (msg, type = '') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2400);
  };

  const setEntries = (entries) => setDb((d) => ({ ...d, entries }));
  const replaceDb = (data) => setDb(migrate(data));

  const startTimer = (desc, isoStart) => {
    setDb((d) => {
      const entries = d.entries.map((e) => (e.end === null ? { ...e, end: new Date().toISOString() } : e));
      entries.unshift({ id: uid(), description: desc || '', start: isoStart || new Date().toISOString(), end: null });
      return { ...d, entries };
    });
    setNow(Date.now());
  };
  const stopTimer = () =>
    setEntries(db.entries.map((e) => (e.end === null ? { ...e, end: new Date().toISOString() } : e)));
  const editEntry = (id, patch) => setEntries(db.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const delEntry = (id) => {
    setEntries(db.entries.filter((e) => e.id !== id));
    flash('Entry deleted');
  };
  const dupEntry = (e) => {
    startTimer(e.description);
    flash('Resumed — timer running');
  };

  const setTimeField = (id, field, hhmm) => {
    const e = db.entries.find((x) => x.id === id);
    if (!e || !/^\d{1,2}:\d{2}$/.test(hhmm)) return;
    const [h, m] = hhmm.split(':').map(Number);
    const base = new Date(e[field] ?? e.start);
    base.setHours(h, m, base.getSeconds(), base.getMilliseconds()); // keep seconds
    const start = field === 'start' ? base : new Date(e.start);
    const end = field === 'end' ? base : e.end ? new Date(e.end) : null;
    if (end && end < start) return; // keep end >= start
    editEntry(id, { [field]: base.toISOString() });
  };

  // Move a whole entry to another calendar day, preserving the time-of-day and
  // duration (shift start and end by the same delta).
  const setEntryDate = (id, ymd) => {
    const e = db.entries.find((x) => x.id === id);
    if (!e || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return;
    const [Y, Mo, D] = ymd.split('-').map(Number);
    const oldStart = new Date(e.start);
    const newStart = new Date(oldStart);
    newStart.setFullYear(Y, Mo - 1, D);
    const delta = newStart.getTime() - oldStart.getTime();
    if (delta === 0) return;
    const patch = { start: newStart.toISOString() };
    if (e.end) patch.end = new Date(new Date(e.end).getTime() + delta).toISOString();
    editEntry(id, patch);
  };

  const groups = useMemo(() => {
    if (!db) return [];
    const map = {};
    for (const e of db.entries) (map[dayKey(e.start)] ??= []).push(e);
    return Object.keys(map)
      .sort()
      .reverse()
      .map((k) => ({
        key: k,
        label: dayLabel(k),
        items: map[k].sort((a, b) => new Date(b.start) - new Date(a.start)),
        total: map[k].reduce((s, e) => s + entrySecs(e, now), 0)
      }));
  }, [db, now]);

  const recent = useMemo(
    () => (db ? [...new Set(db.entries.map((e) => e.description).filter(Boolean))].slice(0, 12) : []),
    [db]
  );

  if (!db) return null; // brief blank during initial load

  return (
    <div className="app">
      <div className="topbar">
        <div className="brand">
          <div className="logo">{I.clock}</div>
          <div className="name">
            Tick<span>tock</span>
          </div>
        </div>
        <div className="nav">
          <button className={tab === 'track' ? 'active' : ''} onClick={() => setTab('track')}>
            {I.clock} Track
          </button>
          <button className={tab === 'settings' ? 'active' : ''} onClick={() => setTab('settings')}>
            {I.gear} Settings
          </button>
          <button onClick={() => setShowInvoice(true)}>{I.invoice} Invoice</button>
        </div>
      </div>

      {tab === 'track' && (
        <>
          <TimerBar
            running={running}
            now={now}
            recent={recent}
            onStart={startTimer}
            onStop={stopTimer}
            onDesc={(v) => running && editEntry(running.id, { description: v })}
            onEditTime={setTimeField}
            onEditDate={setEntryDate}
          />
          {groups.length === 0 ? (
            <div className="empty">
              <div className="big">{I.clock}</div>
              <h3>No time tracked yet</h3>
              <p>Type what you're working on above and press the green button.</p>
            </div>
          ) : (
            groups.map((g) => (
              <DayGroup
                key={g.key}
                g={g}
                now={now}
                onEditDesc={(id, v) => editEntry(id, { description: v })}
                onEditTime={setTimeField}
                onEditDate={setEntryDate}
                onDel={delEntry}
                onDup={dupEntry}
              />
            ))
          )}
          <div className="hint">
            Exact time is always kept. Invoices round each entry <b>up</b> to the next 10&nbsp;min. · Press{' '}
            <kbd>Enter</kbd> in the bar to start.
          </div>
        </>
      )}

      {tab === 'settings' && <Settings db={db} setDb={setDb} replaceDb={replaceDb} flash={flash} />}

      {showInvoice && (
        <InvoiceModal db={db} setDb={setDb} now={now} onClose={() => setShowInvoice(false)} flash={flash} />
      )}

      {toast && (
        <div className={'toast' + (toast.type ? ' ' + toast.type : '')}>
          {I.check}
          {toast.msg}
        </div>
      )}
    </div>
  );
}
