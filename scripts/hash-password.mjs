#!/usr/bin/env node
// Crea l'hash (scrypt) della password del titolare, da mettere su Railway come ADMIN_PASSWORD_HASH.
// Così la password in chiaro non resta salvata da nessuna parte. Uso: node scripts/hash-password.mjs
import { randomBytes, scryptSync } from 'node:crypto';
import readline from 'node:readline';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
rl._writeToOutput = (s) => { if (s.includes('Password')) process.stdout.write(s); }; // non mostra ciò che digiti
rl.question('Password (min. 12 caratteri): ', (pwd) => {
  rl.close();
  console.log();
  if (pwd.length < 12) { console.error('Troppo corta: usa almeno 12 caratteri.'); process.exit(1); }
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(pwd, salt, 64).toString('hex');
  console.log('Metti questo valore su Railway come variabile ADMIN_PASSWORD_HASH,');
  console.log('poi cancella ADMIN_PASSWORD:\n');
  console.log(`${salt}:${hash}\n`);
});
