#!/usr/bin/env node
// Genera il segreto per la verifica a due fattori (2FA) dell'area admin.
// Aggiungilo su Railway come ADMIN_TOTP_SECRET e inseriscilo in Google Authenticator / 1Password / Authy
// ("Inserisci chiave di configurazione", tipo: basato sul tempo).
import { randomBytes } from 'node:crypto';
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
let bits = ''; for (const b of randomBytes(20)) bits += b.toString(2).padStart(8, '0');
let secret = ''; for (let i = 0; i < bits.length; i += 5) secret += B32[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)];
console.log(`Segreto 2FA (ADMIN_TOTP_SECRET): ${secret}\n`);
console.log(`otpauth://totp/ED%20Digital%20Agency%20Admin?secret=${secret}&issuer=ED%20Digital%20Agency`);
