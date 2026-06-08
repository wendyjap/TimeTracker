import { uid, dayKey } from './lib.js';

// Default data used on first launch (or after a wipe with no backup).
export function seed() {
  const now = new Date();
  const mk = (offDays, h, m, durMin, sec, desc) => {
    const s = new Date(now);
    s.setDate(now.getDate() - offDays);
    s.setHours(h, m, 0, 0);
    const e = new Date(s.getTime() + durMin * 60000 + sec * 1000);
    return { id: uid(), description: desc, start: s.toISOString(), end: e.toISOString() };
  };
  return {
    entries: [
      mk(0, 9, 12, 23, 11, 'Client kickoff call'),
      mk(0, 10, 5, 102, 3, 'Homepage wireframes'),
      mk(0, 14, 20, 6, 40, 'Email + invoicing'),
      mk(1, 13, 0, 50, 0, 'Bug fix — checkout flow'),
      mk(1, 15, 30, 88, 22, 'Design review revisions'),
      mk(2, 9, 45, 130, 0, 'Component library setup')
    ],
    settings: {
      hourlyRate: 150000,
      business: {
        name: 'Your Studio',
        address: 'Jl. Merdeka No. 12\nBandung, Jawa Barat 40115\nIndonesia'
      },
      notes: 'Payment due within 14 days via bank transfer.\nBCA · 1234567890 · a/n Your Name',
      invoiceShowRate: true
    },
    client: { name: 'PT Klien Sejahtera', address: 'Jl. Sudirman Kav. 45\nJakarta Pusat 10210' },
    extras: [
      {
        id: uid(),
        date: dayKey(now.toISOString()),
        description: 'Stock photo license (Unsplash+)',
        amount: 250000
      }
    ],
    invoiceSeq: 6
  };
}

// Bring older / imported data up to the current shape.
export function migrate(d) {
  if (!d || typeof d !== 'object') return seed();
  if (!Array.isArray(d.entries)) d.entries = [];
  if (!d.extras) d.extras = [];
  if (!d.settings) d.settings = seed().settings;
  if (d.settings.invoiceShowRate === undefined) d.settings.invoiceShowRate = true;
  if (!d.client) d.client = { name: '', address: '' };
  if (typeof d.invoiceSeq !== 'number') d.invoiceSeq = 0;
  return d;
}
