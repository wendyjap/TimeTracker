// Pure helpers shared across the renderer.

export const uid = () => Math.random().toString(36).slice(2, 10);
export const pad = (n) => String(n).padStart(2, '0');

export function fmtDur(secs) {
  secs = Math.max(0, Math.floor(secs));
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

// compact billing format e.g. 1:50 / 0:30
export function fmtHm(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}:${pad(m)}`;
}

export const fmtTime = (iso) => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const idr = (n) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(Math.round(n));

export const dayKey = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const dayLabel = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  const same = (a, b) => a.toDateString() === b.toDateString();
  const wd = date.toLocaleDateString('en-US', { weekday: 'long' });
  const md = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (same(date, today)) return { main: 'Today', sub: md };
  if (same(date, yest)) return { main: 'Yesterday', sub: md };
  return { main: wd, sub: md };
};

export const dateInput = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const longDate = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

// rounding: ceil to next 10 minutes, per entry (any entry bills >= 10 min)
export const billMinutes = (secs) => Math.ceil(secs / 600) * 10;
export const entrySecs = (e, now) => (new Date(e.end ?? now) - new Date(e.start)) / 1000;

export function monthRange() {
  const n = new Date();
  const from = new Date(n.getFullYear(), n.getMonth(), 1);
  const to = new Date(n.getFullYear(), n.getMonth() + 1, 0);
  return [dateInput(from.toISOString()), dateInput(to.toISOString())];
}

// Press Enter to commit & drop focus (gives a clear "applied" feel). Skips textareas.
export const blurOnEnter = (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    e.currentTarget.blur();
  }
};
