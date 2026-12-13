/**
 * Validazione lato server dei form admin. Il browser non è mai una barriera: questi controlli
 * girano sempre sul server, qualunque cosa arrivi nella richiesta.
 */

/** Testo: sempre stringa, senza spazi ai bordi, senza caratteri di controllo, con lunghezza massima. */
export function field(value: FormDataEntryValue | null | undefined, max = 2000): string {
  // eslint-disable-next-line no-control-regex
  return String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
}

/** URL ammesso: vuoto, percorso del sito (/...), oppure http(s). Qualsiasi altro schema (javascript:, data:...) → ''. */
export function safeUrl(value: FormDataEntryValue | null | undefined, max = 500): string {
  const v = field(value, max);
  if (!v) return '';
  if (v.startsWith('/') && !v.startsWith('//')) return v;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : '';
  } catch {
    return '';
  }
}

/** Intero entro un intervallo; se non è un numero valido usa il valore di default. */
export function clampInt(value: FormDataEntryValue | null | undefined, min: number, max: number, def: number): number {
  const n = parseInt(String(value ?? ''), 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : def;
}

/** Slug: solo a-z, 0-9 e trattino. */
export function slugify(value: FormDataEntryValue | null | undefined, max = 80): string {
  return field(value, max * 2).toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, max);
}

/** Elenco da textarea (una voce per riga) con limiti su numero e lunghezza delle voci. */
export function lines(value: FormDataEntryValue | null | undefined, maxItems = 20, maxLen = 300): string[] {
  return String(value ?? '').split('\n').map(s => field(s, maxLen)).filter(Boolean).slice(0, maxItems);
}
