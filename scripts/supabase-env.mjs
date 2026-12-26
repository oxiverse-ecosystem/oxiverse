#!/usr/bin/env node
/**
 * supabase-env.mjs — populate .env straight from the Supabase Management API.
 *
 * Kills the "copy 5 values out of the dashboard by hand" loop:
 *   - project URL        <- GET /v1/projects/{ref}
 *   - anon key           <- GET /v1/projects/{ref}/api-keys?reveal=true
 *   - service_role key   <- same
 *   - DATABASE_URL       <- db host + a password we set/generate ourselves
 *   - NEXTAUTH_SECRET, ADMIN_PASSWORD, PUBLISH_API_KEY, R2_* => generated once
 *
 * Usage:
 *   node scripts/supabase-env.mjs                 # use SUPABASE_PROJECT_REF from env/.env
 *   node scripts/supabase-env.mjs --ref abcd...   # explicit project
 *   node scripts/supabase-env.mjs --rotate-db-password
 *   node scripts/supabase-env.mjs --list          # list accessible projects
 *
 * Auth: SUPABASE_ACCESS_TOKEN (personal access token, scopes: projects:read,
 * api_gateway_keys_read, database_config_write) from the environment, or from
 * ~/.config/oxiverse/supabase-token, or ~/.supabase/access-token.
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, chmodSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { randomBytes, randomInt } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ENV_PATH = join(ROOT, '.env');
const API = 'https://api.supabase.com/v1';

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const argOf = (n) => {
  const i = argv.indexOf(`--${n}`);
  return i >= 0 ? argv[i + 1] : undefined;
};

const die = (msg) => {
  console.error(`\n  ✖ ${msg}\n`);
  process.exit(1);
};

/* ---------- token ---------- */

function readToken() {
  if (process.env.SUPABASE_ACCESS_TOKEN) return { token: process.env.SUPABASE_ACCESS_TOKEN.trim(), from: 'env' };
  const candidates = [
    join(homedir(), '.config', 'oxiverse', 'supabase-token'),
    join(homedir(), '.supabase', 'access-token'),
  ];
  for (const p of candidates) {
    if (existsSync(p)) {
      const t = readFileSync(p, 'utf8').trim();
      if (t) return { token: t, from: p };
    }
  }
  return null;
}

/* ---------- .env read/write (plaintext, before dotenvx encrypt) ---------- */

function parseEnv(text) {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[k] = v;
  }
  return out;
}

function loadEnv() {
  return existsSync(ENV_PATH) ? parseEnv(readFileSync(ENV_PATH, 'utf8')) : {};
}

function saveEnv(values) {
  const order = [
    'DATABASE_URL', 'DIRECT_URL',
    'SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY',
    'SUPABASE_PROJECT_REF', 'SUPABASE_DB_PASSWORD', 'SUPABASE_ACCESS_TOKEN',
    'NEXTAUTH_SECRET', 'NEXTAUTH_URL',
    'ADMIN_EMAIL', 'ADMIN_PASSWORD',
    'PUBLISH_API_KEY',
    'R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET_NAME',
  ];
  const keys = [...order.filter((k) => k in values), ...Object.keys(values).filter((k) => !order.includes(k))];
  const body = keys.map((k) => `${k}=${/[\s#"'$`]/.test(values[k]) ? JSON.stringify(values[k]) : values[k]}`).join('\n');
  writeFileSync(ENV_PATH, `# Managed by scripts/supabase-env.mjs — encrypt with: npx dotenvx encrypt\n${body}\n`, 'utf8');
  try { chmodSync(ENV_PATH, 0o600); } catch {}
}

/* ---------- secrets ---------- */

const b64 = (n = 32) => randomBytes(n).toString('base64');
const strongPassword = () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < 28; i++) s += alphabet[randomInt(alphabet.length)];
  return `${s}-${randomInt(1000, 9999)}`;
};

/* ---------- api ---------- */

function client(token) {
  return async function call(method, path, body) {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'oxiverse-supabase-env/1.0',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json;
    try { json = text ? JSON.parse(text) : null; } catch { json = text; }
    if (!res.ok) {
      const hint =
        res.status === 401 ? ' — token rejected; create a new personal access token at https://supabase.com/dashboard/account/tokens' :
        res.status === 403 ? ' — token lacks scopes (need projects:read, api_gateway_keys_read, database_config_write)' : '';
      die(`${method} ${path} -> ${res.status} ${res.statusText}${hint}\n     ${JSON.stringify(json)?.slice(0, 400)}`);
    }
    return json;
  };
}

/* ---------- main ---------- */

const env = loadEnv();

const auth = readToken();

/* no token yet: seed the locally-generated secrets so the app can boot on
   placeholders, and explain what's still missing. */
if (!auth && !flag('list')) {
  const seeded = { ...env };
  let added = false;
  const seed = (k, v) => { if (!seeded[k]) { seeded[k] = v; added = true; } };
  seed('NEXTAUTH_SECRET', b64(32));
  seed('NEXTAUTH_URL', 'http://localhost:3000');
  seed('ADMIN_EMAIL', 'admin@oxiverse.com');
  seed('ADMIN_PASSWORD', strongPassword());
  seed('PUBLISH_API_KEY', b64(32));
  if (added) saveEnv(seeded);
  console.log(
    `\n  ⚠ No Supabase access token found — generated local secrets` +
    `${added ? ` and wrote ${ENV_PATH.replace(ROOT, '.')}` : ' (already present)'}.\n\n` +
    `    Supabase values still missing. To fill them automatically:\n` +
    `      1. Create a personal access token: https://supabase.com/dashboard/account/tokens\n` +
    `      2. Save it once (any ONE of these):\n` +
    `           setx SUPABASE_ACCESS_TOKEN "<token>"                   (new shells only)\n` +
    `           printf '<token>' > ~/.config/oxiverse/supabase-token    (read by this script)\n` +
    `           printf '<token>' > ~/.supabase/access-token             (shared with the supabase CLI)\n` +
    `      3. npm run env:pull -- --list        # find your project ref\n` +
    `         npm run env:pull -- --ref <ref>   # writes DATABASE_URL, keys, password\n\n` +
    `    Then seal the file:  npm run env:encrypt\n`
  );
  process.exit(0);
}

const call = client(auth?.token ?? '');

if (flag('list')) {
  if (!auth) die('No Supabase access token found — see the steps printed by: npm run env:pull');
  const projects = await call('GET', '/projects');
  console.log('\n  Projects:');
  for (const p of projects) console.log(`   ${p.ref}  ${p.status.padEnd(16)} ${p.name}  (${p.region})`);
  console.log('');
  process.exit(0);
}

const ref = argOf('ref') || process.env.SUPABASE_PROJECT_REF || env.SUPABASE_PROJECT_REF;
if (!ref && !auth) die('No project ref. Re-run with --ref <project-ref> (see: npm run env:pull -- --list)');
if (!ref) {
  const projects = await call('GET', '/projects');
  const names = projects.map((p) => `${p.ref} (${p.name})`).join('\n     ');
  die(`No project ref given. Re-run with --ref <project-ref>. Accessible projects:\n     ${names}`);
}

console.log(`\n  → project ${ref}`);

const project = await call('GET', `/projects/${ref}`);
const dbHost = project.database?.host;
if (!dbHost) die('Project has no database host yet — is it still provisioning?');
console.log(`    host ${dbHost}   status ${project.status}`);

/* keys */
const rawKeys = await call('GET', `/projects/${ref}/api-keys?reveal=true`);
const pickKey = (types, names) => {
  for (const t of types) {
    const hit = rawKeys.find((k) => k.type === t && k.api_key);
    if (hit) return hit.api_key;
  }
  for (const n of names) {
    const hit = rawKeys.find((k) => k.name === n && k.api_key);
    if (hit) return hit.api_key;
  }
  return undefined;
};
const anonKey = pickKey(['legacy'], ['anon']) ?? pickKey(['publishable'], []);
const serviceKey = pickKey(['secret'], ['service_role']);
if (!anonKey) die(`Could not find an anon/publishable key. Keys returned: ${rawKeys.map((k) => `${k.type ?? '?'}:${k.name}`).join(', ')}`);
if (!serviceKey) console.warn('    ! no service_role/secret key found — SUPABASE_SERVICE_ROLE_KEY left as-is');

/* database password */
let dbPassword = env.SUPABASE_DB_PASSWORD;
if (flag('rotate-db-password') || !dbPassword) {
  dbPassword = flag('rotate-db-password') ? strongPassword() : (dbPassword || strongPassword());
  if (!flag('rotate-db-password')) {
    console.warn(
      '\n    ⚠ No SUPABASE_DB_PASSWORD stored locally. This will SET a new password on the project,\n' +
      '      invalidating every other deployment that uses the current one (e.g. Vercel prod).\n' +
      '      If prod is live, paste the existing password into .env as SUPABASE_DB_PASSWORD\n' +
      '      (npm run env:decrypt) and re-run — nothing gets rotated. Ctrl-C to abort.\n'
    );
    await new Promise((r) => setTimeout(r, 4000));
  }
  process.stdout.write(`    setting DB password … `);
  await call('PATCH', `/projects/${ref}/database/password`, { password: dbPassword });
  console.log('ok');
}

const pooled = dbHost.includes('pooler.supabase.com');
const directUrl = `postgresql://postgres:${encodeURIComponent(dbPassword)}@${dbHost}:5432/postgres`;
const pooledUrl = pooled
  ? `postgresql://postgres.${ref}:${encodeURIComponent(dbPassword)}@${dbHost}:6543/postgres?pgbouncer=true&connection_limit=1`
  : `postgresql://postgres:${encodeURIComponent(dbPassword)}@${dbHost}:6543/postgres?pgbouncer=true`;

const next = { ...env };
next.DATABASE_URL = pooledUrl;
next.DIRECT_URL = directUrl;
next.SUPABASE_URL = `https://${ref}.supabase.co`;
next.SUPABASE_ANON_KEY = anonKey;
if (serviceKey) next.SUPABASE_SERVICE_ROLE_KEY = serviceKey;
next.SUPABASE_PROJECT_REF = ref;
next.SUPABASE_DB_PASSWORD = dbPassword;

if (!next.NEXTAUTH_SECRET) next.NEXTAUTH_SECRET = b64(32);
if (!next.NEXTAUTH_URL) next.NEXTAUTH_URL = 'http://localhost:3000';
if (!next.ADMIN_EMAIL) next.ADMIN_EMAIL = 'admin@oxiverse.com';
if (!next.ADMIN_PASSWORD) next.ADMIN_PASSWORD = strongPassword();
if (!next.PUBLISH_API_KEY) next.PUBLISH_API_KEY = b64(32);
if (!next.R2_BUCKET_NAME) next.R2_BUCKET_NAME = '';
for (const k of ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY']) if (!(k in next)) next[k] = '';

saveEnv(next);

const mask = (v) => (!v ? '(empty)' : v.length <= 12 ? v : `${v.slice(0, 6)}…${v.slice(-4)} (${v.length} chars)`);
console.log('\n  .env written:');
for (const k of ['DATABASE_URL', 'DIRECT_URL', 'SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'NEXTAUTH_SECRET', 'ADMIN_EMAIL', 'ADMIN_PASSWORD', 'PUBLISH_API_KEY']) {
  console.log(`    ${k.padEnd(26)} ${k === 'SUPABASE_URL' || k === 'ADMIN_EMAIL' || k === 'NEXTAUTH_URL' ? next[k] : mask(next[k])}`);
}
console.log(`\n  Next: npx dotenvx encrypt   (then never touch the plaintext again)\n`);
