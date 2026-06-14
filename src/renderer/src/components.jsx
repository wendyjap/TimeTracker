import React, { useState, useEffect, useRef } from 'react';
import { I } from './icons.jsx';
import { fmtDur, fmtTime, dateInput, entrySecs, blurOnEnter } from './lib.js';
import { DatePicker } from './DatePicker.jsx';

/* ============================ TimerBar ============================ */
export function TimerBar({ running, now, recent, onStart, onStop, onDesc, onEditTime, onEditDate }) {
  const [draft, setDraft] = useState('');
  const todayStr = () => dateInput(new Date().toISOString());
  const nowHHMM = () => fmtTime(new Date().toISOString());
  const [customDate, setCustomDate] = useState(todayStr);
  const [customTime, setCustomTime] = useState(nowHHMM);
  const [dtTouched, setDtTouched] = useState(false);
  const [runDate, setRunDate] = useState(() => running ? dateInput(running.start) : '');
  const [runTime, setRunTime] = useState(() => running ? fmtTime(running.start) : '');
  useEffect(() => {
    if (running) { setRunDate(dateInput(running.start)); setRunTime(fmtTime(running.start)); }
  }, [running?.start]);

  const elapsed = running ? entrySecs(running, now) : 0;
  const resetNow = () => { setCustomDate(todayStr()); setCustomTime(nowHHMM()); setDtTouched(false); };

  const start = () => {
    let isoStart = null;
    if (dtTouched) {
      const d = new Date(customDate + 'T' + customTime + ':00');
      if (!isNaN(d.getTime())) isoStart = d.toISOString();
    }
    onStart(draft, isoStart);
    setDraft('');
    resetNow();
  };

  return (
    <div className={'timerbar' + (running ? ' running' : '')}>
      <input
        className="desc"
        list="recent-desc"
        placeholder={running ? 'Add a description…' : 'What are you working on?'}
        value={running ? running.description : draft}
        onChange={(e) => (running ? onDesc(e.target.value) : setDraft(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            if (!running) start();
            e.currentTarget.blur();
          }
        }}
      />
      <datalist id="recent-desc">
        {recent.map((r) => (
          <option key={r} value={r} />
        ))}
      </datalist>

      <div className="bar-divider" />

      <div className="bar-dt">
        <span className="dt-label">Start</span>
        {running ? (
          <>
            <DatePicker value={runDate} onChange={(v)=>{ setRunDate(v); onEditDate(running.id, v); }} />
            <input className="etime" value={runTime}
              onChange={(ev) => setRunTime(ev.target.value)}
              onBlur={() => onEditTime(running.id, 'start', runTime)}
              onKeyDown={(ev) => ev.key === 'Enter' && ev.target.blur()} />
          </>
        ) : (
          <>
            <DatePicker value={customDate} onChange={(v)=>{ setCustomDate(v); setDtTouched(true); }} />
            <input className="etime" value={customTime}
              onChange={(ev) => { setCustomTime(ev.target.value); setDtTouched(true); }}
              onKeyDown={blurOnEnter} />
            {dtTouched && <button className="nowbtn" onClick={resetNow}>↺ now</button>}
          </>
        )}
      </div>

      <span className={'elapsed' + (running ? '' : ' idle')}>{fmtDur(elapsed)}</span>
      {running ? (
        <button className="startbtn stop" onClick={onStop} title="Stop">
          <span className="sq" />
        </button>
      ) : (
        <button className="startbtn go" onClick={start} title="Start">
          {I.play}
        </button>
      )}
    </div>
  );
}

/* ============================ DayGroup / EntryRow ============================ */
export function DayGroup({ g, now, onEditDesc, onEditTime, onEditDate, onDel, onDup }) {
  return (
    <div className="daygroup">
      <div className="dayhead">
        <div className="d">
          {g.label.main}
          <small>{g.label.sub}</small>
        </div>
        <div className="total">{fmtDur(g.total)}</div>
      </div>
      <div className="entries">
        {g.items.map((e) => (
          <EntryRow
            key={e.id}
            e={e}
            now={now}
            onEditDesc={onEditDesc}
            onEditTime={onEditTime}
            onEditDate={onEditDate}
            onDel={onDel}
            onDup={onDup}
          />
        ))}
      </div>
    </div>
  );
}

function EntryRow({ e, now, onEditDesc, onEditTime, onEditDate, onDel, onDup }) {
  const live = e.end === null;
  const secs = entrySecs(e, now);
  const [start, setStart] = useState(fmtTime(e.start));
  const [end, setEnd] = useState(e.end ? fmtTime(e.end) : '');
  const [date, setDate] = useState(dateInput(e.start));
  useEffect(() => {
    setStart(fmtTime(e.start));
  }, [e.start]);
  useEffect(() => {
    setEnd(e.end ? fmtTime(e.end) : '');
  }, [e.end]);
  useEffect(() => {
    setDate(dateInput(e.start));
  }, [e.start]);

  return (
    <div className="entry">
      <input
        className={'edesc' + (e.description ? '' : ' empty')}
        list="recent-desc"
        placeholder="(no description)"
        value={e.description}
        onChange={(ev) => onEditDesc(e.id, ev.target.value)}
        onKeyDown={blurOnEnter}
      />
      <div className="timepair">
        {!live && (
          <DatePicker value={date} onChange={(v)=>{ setDate(v); onEditDate(e.id, v); }} />
        )}
        <input
          value={start}
          onChange={(ev) => setStart(ev.target.value)}
          onBlur={() => onEditTime(e.id, 'start', start)}
          onKeyDown={(ev) => ev.key === 'Enter' && ev.target.blur()}
        />
        <span className="arrow">→</span>
        {live ? (
          <span className="runtag">
            <span className="pulse" />
            now
          </span>
        ) : (
          <input
            value={end}
            onChange={(ev) => setEnd(ev.target.value)}
            onBlur={() => onEditTime(e.id, 'end', end)}
            onKeyDown={(ev) => ev.key === 'Enter' && ev.target.blur()}
          />
        )}
      </div>
      <div className="edur" style={live ? { color: 'var(--go)' } : null}>
        {fmtDur(secs)}
      </div>
      <div className="eactions">
        <button className="iconbtn" title="Resume / duplicate" onClick={() => onDup(e)}>
          {I.copy}
        </button>
        <button className="iconbtn danger" title="Delete" onClick={() => onDel(e.id)}>
          {I.trash}
        </button>
      </div>
    </div>
  );
}

/* ============================ Settings ============================ */
export function Settings({ db, setDb, replaceDb, flash }) {
  const s = db.settings;
  const c = db.client;
  const set = (path, val) => {
    setDb((d) => {
      const n = structuredClone(d);
      if (path[0] === 'settings') {
        if (path.length === 2) n.settings[path[1]] = val;
        else n.settings[path[1]][path[2]] = val;
      } else if (path[0] === 'client') n.client[path[1]] = val;
      return n;
    });
  };

  const doExport = async () => {
    const res = await window.api.exportData(db);
    if (res && !res.canceled) flash('Backup saved');
  };
  const doImport = async () => {
    const res = await window.api.importData();
    if (!res || res.canceled) return;
    if (res.error) {
      flash(res.error, 'warn');
      return;
    }
    replaceDb(res.data);
    flash('Backup restored');
  };

  return (
    <div className="panel">
      <h2>Settings</h2>
      <p className="sub">Used on every invoice. Saved automatically to this computer.</p>

      <div className="sectionlabel">Your business</div>
      <div className="fieldgrid">
        <div className="field full">
          <label>Business name</label>
          <input value={s.business.name} onChange={(e) => set(['settings', 'business', 'name'], e.target.value)} onKeyDown={blurOnEnter} />
        </div>
        <div className="field full">
          <label>Business address</label>
          <textarea value={s.business.address} onChange={(e) => set(['settings', 'business', 'address'], e.target.value)} />
        </div>
      </div>

      <div className="sectionlabel">Client</div>
      <div className="fieldgrid">
        <div className="field full">
          <label>Client name</label>
          <input value={c.name} onChange={(e) => set(['client', 'name'], e.target.value)} onKeyDown={blurOnEnter} />
        </div>
        <div className="field full">
          <label>Client address</label>
          <textarea value={c.address} onChange={(e) => set(['client', 'address'], e.target.value)} />
        </div>
      </div>

      <div className="sectionlabel">Billing</div>
      <div className="fieldgrid">
        <div className="field">
          <label>Hourly rate (IDR)</label>
          <div className="raterow">
            <span className="pfx">Rp</span>
            <input
              type="number"
              value={s.hourlyRate}
              onChange={(e) => set(['settings', 'hourlyRate'], Number(e.target.value))}
              onKeyDown={blurOnEnter}
            />
          </div>
        </div>
        <div className="field">
          <label>Rounding</label>
          <input value="Round up to 10 min · per entry" disabled style={{ color: 'var(--muted)', background: '#f7f7f4' }} />
        </div>
        <div className="field full">
          <label>Invoice notes / payment terms</label>
          <textarea value={s.notes} onChange={(e) => set(['settings', 'notes'], e.target.value)} />
        </div>
      </div>

      <div className="sectionlabel">Backup &amp; data</div>
      <div className="backup-row">
        <button className="btn ghost" onClick={doExport}>{I.save} Export backup…</button>
        <button className="btn ghost" onClick={doImport}>{I.upload} Restore backup…</button>
        <button className="linkbtn" onClick={() => window.api.revealData()}>Show data file</button>
      </div>
      <p className="backup-note">
        Your data is stored on this computer, outside the app — so it survives reinstalling Ticktock.
        Use <b>Export backup</b> to keep a portable copy or move to another machine, and <b>Restore</b> to load it back.
      </p>

      <div style={{ marginTop: 22 }}>
        <span className="saved">{I.check} Changes save as you type</span>
      </div>
    </div>
  );
}
