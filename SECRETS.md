# Secrets & `.env` management

`.env` is **encrypted at rest with [dotenvx](https://dotenvx.com)** and is safe to commit.
The private key lives in `.env.keys`, which is gitignored.

```
.env        encrypted (AES-256-GCM, public key in DOTENV_PUBLIC_KEY)   → safe to commit/back up
.env.keys   private key DOTENV_PRIVATE_KEY_<PUBKEY>                    → NEVER commit, NEVER sync next to .env
```

Every npm script that needs the env goes through `dotenvx run -- …`:

| command | what it does |
| --- | --- |
| `npm run dev` | decrypts `.env` in memory → `next dev` |
| `npm run build` / `start` | same for production |
| `npm run db:push` / `db:studio` / `db:seed` | Prisma with the decrypted env |
| `npm run env:pull [-- --ref <ref>]` | pulls Supabase URL + keys + DB password from the Management API and rewrites `.env` |
| `npm run env:decrypt` | writes plaintext `.env` for manual editing (re-seal with `npm run env:encrypt`) |
| `npm run env:encrypt` | seals `.env` |
| `npm run env:edit` | decrypt → re-pull → encrypt in one shot |

## No more copying from the Supabase dashboard

```bash
# once
printf '<personal-access-token>' > ~/.config/oxiverse/supabase-token
#   token from https://supabase.com/dashboard/account/tokens
#   scopes: projects:read, api_gateway_keys_read, database_config_write

npm run env:pull -- --list          # find your project ref
npm run env:pull -- --ref abcdefgh  # writes everything
npm run env:encrypt
```

What the script fills in:

- `SUPABASE_URL` — from the ref
- `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — `GET /v1/projects/{ref}/api-keys?reveal=true`
- `DATABASE_URL` / `DIRECT_URL` — DB host from `GET /v1/projects/{ref}` plus a password the script **generates and sets** via `PATCH /v1/projects/{ref}/database/password`
- `NEXTAUTH_SECRET`, `ADMIN_PASSWORD`, `PUBLISH_API_KEY` — generated once, never re-rolled on re-runs
- `SUPABASE_DB_PASSWORD` — kept so the script never rotates it accidentally; `--rotate-db-password` forces it

R2 credentials are the only values still entered by hand (no API pull wired up yet); set them to `""` if PDF storage is unused.

⚠️ **The DB password is project-wide.** `PATCH /database/password` invalidates it for *every* client — including the Vercel prod deployment. The script warns and pauses 4s before doing it. If prod is live, paste the current password into `.env` as `SUPABASE_DB_PASSWORD` first (then nothing is rotated). The password itself cannot be read back through the API.

## Local Postgres (removed)

The throwaway dev container (`oxiverse-pg`, `:5433`, volume `oxiverse-pgdata`) has been deleted —
it was only a stopgap while `DATABASE_URL` was unknown. **Dev now uses the live Supabase project.**
That means:
- `npm run db:push` would ALTER the production schema — don't run it casually.
- `npm run db:seed` creates/updates the admin `User` row in production.
- Blog CRUD in `/admin` writes to the live site.
- Health check: `npm run db:check` (prints db name, server, row counts — never the URL).

To get isolation back, run a fresh local Postgres and point `DATABASE_URL`/`DIRECT_URL` at it:

```bash
docker run -d --name oxiverse-pg -e POSTGRES_PASSWORD=<pw> -e POSTGRES_USER=oxiverse \
  -e POSTGRES_DB=oxiverse -p 5433:5432 -v oxiverse-pgdata:/var/lib/postgresql/data postgres:14-alpine
npm run db:push && npm run db:seed
```

## Duplicate keys

If you edit `.env` after `env:decrypt`, **replace** lines rather than appending. A stale
`encrypted:…` line left next to a fresh plaintext one silently resolves to whichever appears
last — check with `grep -oE '^[A-Za-z_]+=' .env | sort | uniq -d` (must print nothing).

Switch dev to Supabase without touching prod credentials:

```bash
npm run env:decrypt
# set SUPABASE_DB_PASSWORD=<existing password from the dashboard> and DATABASE_URL/DIRECT_URL
# to the pooler host, then:
npm run env:encrypt
```

Remove the local container entirely:

```bash
docker rm -f oxiverse-pg && docker volume rm oxiverse-pgdata
```

## Rules

1. Never `cat .env` for long or paste it into a chat/screenshot — decrypt only when editing, re-seal immediately.
2. Back up `.env.keys` **somewhere other than the repo and other than a copy of `.env`** (this is the one file whose loss breaks the encrypted file's usefulness).
3. Traffic through `dotenvx run` never writes plaintext to disk. A raw `next dev` **without** the wrapper sees no env — that's intentional.
4. Vercel/production env vars are still set in the dashboard; this scheme covers local dev + recovery.

## Port note

Port 3000 on this machine is held by the Docker stack (`com.docker.backend`), so `next dev` binds **3001**. `NEXTAUTH_URL` in `.env` is set to match; change both if you free 3000.
