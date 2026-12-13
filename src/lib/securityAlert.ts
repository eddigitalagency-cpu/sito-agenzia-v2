import { Resend } from 'resend';
import { rateLimit, getCount, resetLimit } from './rateLimit';

/**
 * Avviso di sicurezza: dopo ALERT_AFTER tentativi di login falliti di fila (stesso IP oppure
 * stessa email) viene mandata una mail al titolare. Il contatore si azzera con un login riuscito.
 * La password digitata non viene mai registrata né inviata.
 */
const ALERT_AFTER = 5;
const WINDOW = 15 * 60 * 1000;
const ALERT_COOLDOWN = 30 * 60 * 1000; // al massimo una mail ogni 30 minuti per lo stesso bersaglio
const ALERT_TO = 'enzo@eddigitalagency.it';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function recordLoginFailure(ip: string, email: string): void {
  const targets: [string, string][] = [[`fail:ip:${ip}`, `l'indirizzo ${ip}`]];
  if (email) targets.push([`fail:email:${email}`, `l'account ${email}`]);
  for (const [key, label] of targets) {
    rateLimit(key, 1_000_000, WINDOW);
    if (getCount(key) === ALERT_AFTER && rateLimit(`alert:${key}`, 1, ALERT_COOLDOWN)) {
      void sendAlert(label, ip, email, getCount(key));
    }
  }
}

export function recordLoginSuccess(ip: string, email: string): void {
  resetLimit(`fail:ip:${ip}`);
  if (email) resetLimit(`fail:email:${email}`);
  console.info(`[SECURITY] login admin riuscito ip=${ip}`);
}

async function sendAlert(label: string, ip: string, email: string, count: number): Promise<void> {
  const when = new Date().toLocaleString('it-IT', { timeZone: 'Europe/Rome' });
  console.warn(`[SECURITY] ${count} login admin falliti di fila per ${label} (${when})`);
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;
  try {
    await new Resend(apiKey).emails.send({
      from: 'ED Digital Agency <onboarding@resend.dev>',
      to: ALERT_TO,
      subject: `⚠️ ${count} tentativi di accesso falliti all'area admin`,
      html: `<div style="font-family:system-ui,sans-serif;max-width:560px">
        <h2 style="margin:0 0 12px">Tentativi di accesso falliti</h2>
        <p>Ci sono stati <b>${count} tentativi di login sbagliati di fila</b> per ${esc(label)}.</p>
        <p>Quando: ${esc(when)}<br>Indirizzo IP: ${esc(ip)}<br>Email provata: ${esc(email || '(solo password)')}</p>
        <p>Se sei stato tu non serve fare nulla. Altrimenti cambia la password dell'area admin su Railway.</p>
        <p style="color:#888;font-size:12px">Il sito blocca già altri tentativi dallo stesso indirizzo per 15 minuti.</p></div>`,
    });
  } catch (e) {
    console.error('[SECURITY] invio avviso fallito', e);
  }
}
