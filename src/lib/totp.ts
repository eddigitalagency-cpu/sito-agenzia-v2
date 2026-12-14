import { createHmac, timingSafeEqual } from 'node:crypto';

/** Verifica a due fattori TOTP (RFC 6238: SHA-1, 30 secondi, 6 cifre) — compatibile con Google Authenticator, 1Password, Authy. */

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Decode(input: string): Buffer {
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = '';
  for (const c of clean) bits += B32.indexOf(c).toString(2).padStart(5, '0');
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

export function base32Encode(buf: Buffer): string {
  let bits = '';
  for (const b of buf) bits += b.toString(2).padStart(8, '0');
  let out = '';
  for (let i = 0; i < bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)];
  return out;
}

export function totpAt(secret: Buffer, timeMs: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(timeMs / 1000 / 30)));
  const h = createHmac('sha1', secret).update(counter).digest();
  const off = h[h.length - 1] & 0x0f;
  const code = (h.readUInt32BE(off) & 0x7fffffff) % 1_000_000;
  return String(code).padStart(6, '0');
}

const usedSteps = new Set<number>(); // passi già consumati (un codice vale una sola volta)

/**
 * Come verifyTotp, ma ogni codice vale UNA sola volta: un codice già accettato (o più vecchio di uno
 * già accettato) viene rifiutato, quindi non si può riusare se qualcuno lo intercetta. In memoria:
 * si azzera al riavvio, ma serve solo a coprire i 30–60 secondi di validità di un codice.
 */
export function verifyTotpOnce(base32Secret: string, code: string, now = Date.now()): boolean {
  const secret = base32Decode(base32Secret);
  if (!secret.length || !/^\d{6}$/.test(code)) return false;
  let matched = 0;
  for (const drift of [-1, 0, 1]) {
    const step = Math.floor(now / 30_000) + drift;
    const a = Buffer.from(totpAt(secret, step * 30_000));
    const b = Buffer.from(code);
    if (a.length === b.length && timingSafeEqual(a, b)) matched = step; // niente uscita anticipata
  }
  if (!matched || usedSteps.has(matched)) return false;
  usedSteps.add(matched);
  for (const st of usedSteps) if (st < matched - 4) usedSteps.delete(st);
  return true;
}

/** true se `code` è il codice corrente (o quello adiacente, per piccoli scarti di orologio). */
export function verifyTotp(base32Secret: string, code: string, now = Date.now()): boolean {
  const secret = base32Decode(base32Secret);
  if (!secret.length || !/^\d{6}$/.test(code)) return false;
  let ok = false;
  for (const drift of [-30_000, 0, 30_000]) {
    const a = Buffer.from(totpAt(secret, now + drift));
    const b = Buffer.from(code);
    if (a.length === b.length && timingSafeEqual(a, b)) ok = true; // niente uscita anticipata: tempo costante
  }
  return ok;
}
