import React, { useState, useMemo } from 'react';
import { I } from './icons.jsx';
import {
  fmtHm,
  idr,
  dayKey,
  dateInput,
  longDate,
  billMinutes,
  entrySecs,
  monthRange,
  blurOnEnter
} from './lib.js';
import { DatePicker } from './DatePicker.jsx';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const nl = (s) => esc(s).replace(/\n/g, '<br/>');

/* Build a fully self-contained invoice document that the main process
   renders to PDF. Kept in lockstep with the on-screen preview below. */
export function buildInvoiceHtml(v) {
  const rows = v.tableLines
    .map(
      (l) => `<tr>
        <td class="date">${esc(longDate(l.dateKey))}</td>
        <td>${esc(l.desc)}${l.type === 'extra' ? '<span class="ltag">expense</span>' : ''}</td>
        ${v.showRate ? `<td class="hrs r">${l.type === 'time' ? esc(fmtHm(l.billMin)) : '—'}</td>` : ''}
        <td class="amt r">${esc(idr(l.amount))}</td>
      </tr>`
    )
    .join('');

  const totals = [
    v.showRate ? `<div class="row"><span>Billable hours</span><span class="v">${esc(fmtHm(v.totalMin))}</span></div>` : '',
    v.showRate ? `<div class="row"><span>Rate</span><span class="v">${esc(idr(v.rate))}/hr</span></div>` : '',
    v.showRate && v.extraAmt > 0
      ? `<div class="row"><span>Services subtotal</span><span class="v">${esc(idr(v.timeAmt))}</span></div>`
      : '',
    v.extraAmt > 0 ? `<div class="row"><span>Expenses &amp; items</span><span class="v">${esc(idr(v.extraAmt))}</span></div>` : '',
    `<div class="row grand"><span>Total</span><span class="v">${esc(idr(v.totalAmt))}</span></div>`
  ].join('');

  return `<!doctype html><html><head><meta charset="utf-8"/>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet"/>
<style>
  :root{--ink:#1b1b1f;--muted:#6c6c75;--faint:#9a9aa2;--line:#e9e9e4;--line-strong:#deded8;--accent:#3e63dd;--amber:#f2a30f;}
  *{box-sizing:border-box;}
  body{margin:0;font-family:'Plus Jakarta Sans',system-ui,sans-serif;color:var(--ink);font-size:13px;line-height:1.55;-webkit-font-smoothing:antialiased;}
  .invoice{padding:4px 2px;}
  .inv-top{display:flex;justify-content:space-between;align-items:flex-start;gap:30px;padding-bottom:26px;border-bottom:2px solid var(--ink);}
  .inv-biz .bname{font-size:18px;font-weight:800;}
  .inv-biz .addr{color:var(--muted);white-space:pre-line;margin-top:6px;font-size:12.5px;}
  .inv-title{text-align:right;}
  .inv-title h1{margin:0;font-size:30px;font-weight:800;letter-spacing:.04em;color:var(--accent);}
  .inv-title .num{font-family:'JetBrains Mono',monospace;color:var(--muted);margin-top:4px;font-size:13px;}
  .inv-meta{display:flex;justify-content:space-between;gap:30px;margin:24px 0;}
  .inv-meta .blk .h{font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--faint);margin-bottom:6px;}
  .inv-meta .blk .v{font-weight:600;}
  .inv-meta .blk .addr{color:var(--muted);white-space:pre-line;font-weight:400;font-size:12.5px;margin-top:3px;}
  .inv-meta .dates{text-align:right;font-size:12.5px;}
  .inv-meta .dates div{margin-bottom:4px;}
  .inv-meta .dates span{color:var(--muted);margin-right:10px;}
  table.lines{width:100%;border-collapse:collapse;margin-top:6px;}
  table.lines th{text-align:left;font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--faint);padding:0 0 10px;border-bottom:1px solid var(--line-strong);}
  table.lines th.r,table.lines td.r{text-align:right;}
  table.lines td{padding:11px 0;border-bottom:1px solid var(--line);vertical-align:top;}
  table.lines td.date{color:var(--muted);font-family:'JetBrains Mono',monospace;font-size:12px;white-space:nowrap;padding-right:16px;}
  table.lines td.hrs{font-family:'JetBrains Mono',monospace;white-space:nowrap;padding:0 18px;}
  table.lines td.amt{font-family:'JetBrains Mono',monospace;font-weight:600;white-space:nowrap;}
  .ltag{font-size:10px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--amber);background:#fdf1da;padding:2px 6px;border-radius:5px;margin-left:9px;}
  .inv-totals{display:flex;justify-content:flex-end;margin-top:18px;}
  .inv-totals .box{width:280px;}
  .inv-totals .row{display:flex;justify-content:space-between;padding:7px 0;font-size:13px;}
  .inv-totals .row.grand{border-top:2px solid var(--ink);margin-top:6px;padding-top:14px;font-weight:800;font-size:17px;}
  .inv-totals .row.grand .v{color:var(--accent);font-family:'JetBrains Mono',monospace;}
  .inv-totals .row .v{font-family:'JetBrains Mono',monospace;}
  .inv-notes{margin-top:30px;padding-top:18px;border-top:1px solid var(--line);}
  .inv-notes .h{font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--faint);margin-bottom:6px;}
  .inv-notes p{margin:0;color:var(--muted);font-size:12.5px;}
</style></head>
<body>
  <div class="invoice">
    <div class="inv-top">
      <div class="inv-biz"><div class="bname">${esc(v.biz.name)}</div><div class="addr">${esc(v.biz.address)}</div></div>
      <div class="inv-title"><h1>INVOICE</h1><div class="num">${esc(v.invNo)}</div></div>
    </div>
    <div class="inv-meta">
      <div class="blk"><div class="h">Billed to</div><div class="v">${esc(v.client.name)}</div><div class="addr">${esc(v.client.address)}</div></div>
      <div class="blk dates">
        <div><span>Issue date</span>${esc(v.issue)}</div>
        <div><span>Due date</span>${esc(v.due)}</div>
        <div><span>Period</span>${esc(v.periodFrom)} – ${esc(v.periodTo)}</div>
      </div>
    </div>
    <table class="lines">
      <thead><tr><th>Date</th><th>Description</th>${v.showRate ? '<th class="r" style="padding-right:18px">Hours</th>' : ''}<th class="r">Amount</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="${v.showRate ? 4 : 3}" style="color:#9a9aa2;padding:20px 0">No items in this period.</td></tr>`}</tbody>
    </table>
    <div class="inv-totals"><div class="box">${totals}</div></div>
    <div class="inv-notes"><div class="h">Notes</div><p>${nl(v.notes)}</p></div>
  </div>
</body></html>`;
}

/* ============================ InvoiceModal ============================ */
export function InvoiceModal({ db, setDb, now, onClose, flash }) {
  const [m0, m1] = monthRange();
  const [from, setFrom] = useState(m0);
  const [to, setTo] = useState(m1);
  const rate = db.settings.hourlyRate;
  const showRate = db.settings.invoiceShowRate !== false;
  const setShowRate = (val) =>
    setDb((d) => ({ ...d, settings: { ...d.settings, invoiceShowRate: val } }));

  const setPreset = (which) => {
    const n = new Date();
    if (which === 'month') {
      const [a, b] = monthRange();
      setFrom(a);
      setTo(b);
    }
    if (which === 'last') {
      const f = new Date(n.getFullYear(), n.getMonth() - 1, 1);
      const t = new Date(n.getFullYear(), n.getMonth(), 0);
      setFrom(dateInput(f.toISOString()));
      setTo(dateInput(t.toISOString()));
    }
    if (which === 'week') {
      const f = new Date(n);
      f.setDate(n.getDate() - 6);
      setFrom(dateInput(f.toISOString()));
      setTo(dateInput(n.toISOString()));
    }
  };

  const timeLines = useMemo(() => {
    const f = new Date(from + 'T00:00:00').getTime();
    const t = new Date(to + 'T23:59:59').getTime();
    return db.entries
      .filter((e) => e.end && new Date(e.start).getTime() >= f && new Date(e.start).getTime() <= t)
      .sort((a, b) => new Date(a.start) - new Date(b.start))
      .map((e) => {
        const bm = billMinutes(entrySecs(e, now));
        return {
          id: e.id,
          type: 'time',
          dateKey: dayKey(e.start),
          desc: e.description || '(no description)',
          billMin: bm,
          amount: (bm / 60) * rate
        };
      });
  }, [db.entries, from, to, rate, now]);

  const extras = db.extras || [];
  const extraLines = extras
    .filter((x) => x.date >= from && x.date <= to)
    .slice()
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((x) => ({
      id: x.id,
      type: 'extra',
      dateKey: x.date,
      desc: x.description || '(item)',
      amount: Number(x.amount) || 0
    }));

  const tableLines = [...timeLines, ...extraLines].sort((a, b) =>
    a.dateKey < b.dateKey ? -1 : a.dateKey > b.dateKey ? 1 : 0
  );

  const totalMin = timeLines.reduce((s, l) => s + l.billMin, 0);
  const timeAmt = timeLines.reduce((s, l) => s + l.amount, 0);
  const extraAmt = extraLines.reduce((s, l) => s + l.amount, 0);
  const totalAmt = timeAmt + extraAmt;

  const [invNo, setInvNo] = useState('INV-' + String(db.invoiceSeq + 1).padStart(4, '0'));
  const issue = new Date();
  const due = new Date();
  due.setDate(issue.getDate() + 14);
  const fmtD = (d) => d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  const cols = showRate ? 4 : 3;

  const addExtra = () =>
    setDb((d) => ({ ...d, extras: [...(d.extras || []), { id: cryptoId(), date: to, description: '', amount: 0 }] }));
  const editExtra = (id, patch) =>
    setDb((d) => ({ ...d, extras: d.extras.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const delExtra = (id) => setDb((d) => ({ ...d, extras: d.extras.filter((x) => x.id !== id) }));
  const extrasInRange = extras.filter((x) => x.date >= from && x.date <= to);

  const save = async () => {
    const html = buildInvoiceHtml({
      biz: db.settings.business,
      client: db.client,
      invNo,
      issue: fmtD(issue),
      due: fmtD(due),
      periodFrom: longDate(dayKey(from + 'T00:00:00')),
      periodTo: longDate(dayKey(to + 'T00:00:00')),
      tableLines,
      showRate,
      rate,
      totalMin,
      timeAmt,
      extraAmt,
      totalAmt,
      notes: db.settings.notes
    });
    const safe = invNo.replace(/[^\w.-]+/g, '-');
    const res = await window.api.saveInvoice({
      html,
      defaultName: safe + '.pdf',
      lastDir: db.settings.lastInvoiceDir
    });
    if (!res || res.canceled) return;
    setDb((d) => ({
      ...d,
      invoiceSeq: d.invoiceSeq + 1,
      settings: { ...d.settings, lastInvoiceDir: res.dir }
    }));
    flash('Saved ' + invNo);
    onClose();
  };

  const preview = (
    <div className="invoice">
      <div className="inv-wrap">
        <div className="inv-top">
          <div className="inv-biz">
            <div className="bname">{db.settings.business.name}</div>
            <div className="addr">{db.settings.business.address}</div>
          </div>
          <div className="inv-title">
            <h1>INVOICE</h1>
            <div className="num">{invNo}</div>
          </div>
        </div>
        <div className="inv-meta">
          <div className="blk">
            <div className="h">Billed to</div>
            <div className="v">{db.client.name}</div>
            <div className="addr">{db.client.address}</div>
          </div>
          <div className="blk dates">
            <div><span>Issue date</span>{fmtD(issue)}</div>
            <div><span>Due date</span>{fmtD(due)}</div>
            <div><span>Period</span>{longDate(dayKey(from + 'T00:00:00'))} – {longDate(dayKey(to + 'T00:00:00'))}</div>
          </div>
        </div>
        <table className="lines">
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              {showRate && <th className="r" style={{ paddingRight: 18 }}>Hours</th>}
              <th className="r">Amount</th>
            </tr>
          </thead>
          <tbody>
            {tableLines.map((l) => (
              <tr key={l.id}>
                <td className="date">{longDate(l.dateKey)}</td>
                <td>
                  {l.desc}
                  {l.type === 'extra' && <span className="ltag">expense</span>}
                </td>
                {showRate && <td className="hrs r">{l.type === 'time' ? fmtHm(l.billMin) : '—'}</td>}
                <td className="amt r">{idr(l.amount)}</td>
              </tr>
            ))}
            {tableLines.length === 0 && (
              <tr>
                <td colSpan={cols} style={{ color: 'var(--faint)', padding: '20px 0' }}>
                  No items in this period.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="inv-totals">
          <div className="box">
            {showRate && (
              <div className="row">
                <span>Billable hours</span>
                <span className="v">{fmtHm(totalMin)}</span>
              </div>
            )}
            {showRate && (
              <div className="row">
                <span>Rate</span>
                <span className="v">{idr(rate)}/hr</span>
              </div>
            )}
            {showRate && extraAmt > 0 && (
              <div className="row">
                <span>Services subtotal</span>
                <span className="v">{idr(timeAmt)}</span>
              </div>
            )}
            {extraAmt > 0 && (
              <div className="row">
                <span>Expenses &amp; items</span>
                <span className="v">{idr(extraAmt)}</span>
              </div>
            )}
            <div className="row grand">
              <span>Total</span>
              <span className="v">{idr(totalAmt)}</span>
            </div>
          </div>
        </div>
        <div className="inv-notes">
          <div className="h">Notes</div>
          <p>{db.settings.notes}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Create invoice · {invNo}</h2>
          <button className="closebtn" onClick={onClose}>{I.x}</button>
        </div>
        <div className="modal-body">
          <div className="rangerow">
            <div className="field" style={{ flex: '0 0 130px' }}>
              <label>Invoice no.</label>
              <input value={invNo} onChange={(e) => setInvNo(e.target.value)} onKeyDown={blurOnEnter} />
            </div>
            <div className="field">
              <label>From</label>
              <DatePicker className="field-dp" value={from} onChange={setFrom} />
            </div>
            <div className="field">
              <label>To</label>
              <DatePicker className="field-dp" value={to} onChange={setTo} />
            </div>
          </div>
          <div className="preset">
            <button onClick={() => setPreset('month')}>This month</button>
            <button onClick={() => setPreset('last')}>Last month</button>
            <button onClick={() => setPreset('week')}>Last 7 days</button>
          </div>

          <label className="switch" style={{ marginTop: 18 }}>
            <input type="checkbox" checked={showRate} onChange={(e) => setShowRate(e.target.checked)} />
            <span className="track"></span>
            Show rate &amp; billable hours on invoice
          </label>

          <div className="extras-sec">
            <div className="extras-head">
              <span className="t">Expenses &amp; other items</span>
              <button className="addlink" onClick={addExtra}>{I.plus} Add item</button>
            </div>
            {extrasInRange.length === 0 ? (
              <div className="extra-empty">
                No extra items in this period. Add reimbursements, licenses or flat fees here — they appear on the
                invoice without a timer.
              </div>
            ) : (
              extrasInRange.map((x) => (
                <div className="extra-row" key={x.id}>
                  <DatePicker className="xdate-dp" value={x.date} onChange={(v)=>editExtra(x.id,{date:v})} />
                  <input
                    className="xdesc"
                    placeholder="Description (e.g. Stock photos)"
                    value={x.description}
                    onChange={(e) => editExtra(x.id, { description: e.target.value })}
                    onKeyDown={blurOnEnter}
                  />
                  <input
                    className="xamt"
                    type="number"
                    placeholder="0"
                    value={x.amount}
                    onChange={(e) => editExtra(x.id, { amount: Number(e.target.value) })}
                    onKeyDown={blurOnEnter}
                  />
                  <button className="iconbtn danger xdel" onClick={() => delExtra(x.id)} title="Remove">
                    {I.trash}
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="summary">
            <div className="l">
              {timeLines.length} timed · {extraLines.length} item{extraLines.length === 1 ? '' : 's'}
              <b>
                {fmtHm(totalMin)} billable{extraAmt > 0 ? ' + expenses' : ''} · {db.client.name}
              </b>
            </div>
            <div className="amt">{idr(totalAmt)}</div>
          </div>

          <div style={{ marginTop: 18, maxHeight: 230, overflowY: 'auto', border: '1px solid var(--line)', borderRadius: 12 }}>
            {preview}
          </div>
        </div>
        <div className="modal-foot">
          <span style={{ fontSize: 13, color: 'var(--faint)' }}>
            Choose where to save — the PDF is written straight to that folder.
          </span>
          <button className="btn primary" onClick={save}>{I.download} Save PDF</button>
        </div>
      </div>
    </div>
  );
}

// small id for new extras (kept local to avoid an extra import path)
function cryptoId() {
  return Math.random().toString(36).slice(2, 10);
}
