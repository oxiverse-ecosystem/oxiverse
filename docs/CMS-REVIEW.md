# Oxiverse — CMS & site review

Scope: code at commit `51e1626`, live site `oxiverse.com` (audited 2026-12-17), Supabase project `dpgomyqzonhimempmnmh`.
Everything marked ✅ was verified directly (code read, `tsc`, live HTTP, or SQL). Claims in this file that are not marked ✅ are judgement calls.

## Verdict

The CMS is **not** under-built. It already has 10 content types, slug history for pages, an asset browser, banner scheduling, markdown + Mermaid preview, PDF import, a machine-publish API, and correct `requireAdmin()` guards on every mutating route. Swapping in a new CMS today would buy polish at the cost of 4–6 weeks and a mandatory React 19 migration.

**What actually hurts are four small bugs, three of which are hours of work.** Fix those first. Re-evaluate Payload only when the Next 15/16 upgrade is on the table anyway.

---

## P0 — verified bugs (FIXED 2026-12-17)

> All four are now fixed in the working tree. Verification: 12/12 magic-byte upload checks,
> 6/6 draft-visibility checks against the live DB (a real draft row was created, probed and deleted),
> 11/11 authenticated checks against a throwaway Postgres (retitle keeps slug + `publishedAt`,
> slug change writes a `SlugRedirect`, collision returns 409 instead of 500). `tsc --noEmit` still 36
> errors — **unchanged**, none in the touched files (the pre-existing R3F/sitemap/pdf-parse ones remain).

### 1. Draft content is world-readable ✅
`src/app/api/blog/route.ts:19` — `const where = published !== null ? { published: published === 'true' } : {}`.
A bare `GET https://oxiverse.com/api/blog` returns **all** posts including unpublished drafts, with `author.email`. Pagination caps at 10, but `?page=2,3,…` walks the rest.

`src/app/api/blog/[id]/route.ts:10` — `GET` has **no** `requireAdmin()`. Anyone holding an id (cuid, leaked in an admin URL, in the `include: { author: { email } }` payload) reads an unpublished draft in full. Same pattern in `/api/research/[id]`, `/api/admin/pages/[id]`, `/api/admin/banners/[id]`, `/api/admin/ecosystem/[id]`.

*Fix:* default the list to `{ published: true }`; require admin for `?published=false`; add `requireAdmin()` to the five single-record GETs. ~30 min.

### 2. Every save resets `publishedAt` ✅
`src/app/api/blog/[id]/route.ts:77-80` (identical in research):
```ts
if (published !== undefined) { updateData.published = published; updateData.publishedAt = published ? new Date() : null }
```
The editor always sends `published`, so **every edit of a live post** rewrites its publish date to now. That reorders feeds, changes `datePublished` in JSON-LD, and destroys the sitemap's real `lastmod` signal.

*Fix:* only touch `publishedAt` on a `false → true` transition. ~15 min.

### 3. Retitling permanently 404s the old URL ✅
`src/app/api/blog/[id]/route.ts:71-74` recomputes `slug` from the title on any title change, writes no `SlugRedirect`, and does not check for collisions (P2002 surfaces as a 500). `CmsPage` already does this correctly at `src/app/api/admin/pages/[id]/route.ts:37-53` — blog and research just never got the same treatment.

*Fix:* copy the pages pattern — explicit `slug` change, collision check, upsert into `SlugRedirect`. ~45 min.

### 4. Unvalidated uploads into a public bucket ✅
`src/lib/storage.ts:13-18` keeps the client's extension and MIME type; `src/app/api/admin/upload-image/route.ts:13-20` uses the raw `type` form field as a folder name and passes the file straight through. No server-side size cap (bucket allows 50 MB; the 4.5 MB limit is browser-side only). A public bucket + arbitrary extension = an `.svg` or `.html` served from your own storage origin, i.e. stored XSS on a domain you control.

*Fix:* allowlist `image/png|jpeg|webp|gif|avif` + `application/pdf`, derive the extension from the MIME type, cap bytes, force `type` into a known set. ~30 min.

---

## P1 — CMS gaps that will bite next

| Gap | Evidence | Cost |
|---|---|---|
| Admin lists silently stop at 10 rows — the 11th post is unreachable in the UI | `src/app/admin/blog/page.tsx:64` (`setBlogs(data.blogs)` — no `limit`), API default `10` at `route.ts:16` | S |
| No revisions/rollback/autosave; a bad paste overwrites a published article irreversibly | no revision model in `prisma/schema.prisma` | M (1–2 d) |
| Publishing is a boolean — no `scheduledAt`, no review state, no archive | schema `published` + `publishedAt` only | M |
| No draft preview for blog/research (only `CmsPage` has `?preview=1`); the editor's "preview" is a different renderer than the public page | `src/app/blog/[slug]/page.tsx:102` | M |
| No user management, no invite, no password reset — rotating the password means editing `.env` and re-seeding | `prisma/seed.ts:12-28` | M |
| No audit log; `console.error` on Vercel is discarded | grep `audit` → nothing | M |
| Media: no alt text, no dimensions, no usage tracking; deleting an in-use asset leaves broken images | `MediaAsset` has `fileName/url/type/category/size` only | M |
| Newsletter is a bare email row — no double opt-in, no unsubscribe, no export. GDPR/CAN-SPAM exposure | `src/app/api/newsletter/route.ts` | M |
| `/api/admin/redirects` exists with **no admin UI** — the one lever for slug churn is unreachable | no `/admin/redirects` page | S |
| Roadmap writes both Postgres **and** `src/data/roadmap.json`; the file write silently fails on Vercel | `src/app/api/roadmap/route.ts:50-73` | S |
| Revalidation inconsistent — ecosystem/posters/roadmap/categories/tags never call `revalidatePath`, so saves look like they did nothing | vs. `api/blog/route.ts:125-127` | S |
| Schema nits: `Banner.placement`, `RoadmapPhase.status`, `SlugRedirect.type` are free strings while `Project` uses an enum; `RoadmapPhase.items` is untyped `Json`; `authorId`/`categoryId` unindexed | `prisma/schema.prisma` | S |

---

## P2 — build hygiene

- **`tsc --noEmit` reports 36 errors** ✅ and `next.config.js` sets `ignoreBuildErrors: true` + `ignoreDuringBuilds: true`, so none of them can ever fail a build.
  - 29 are R3F JSX intrinsics: `three-jsx.d.ts` *exports* an interface instead of augmenting the global `JSX` namespace, so it never applies.
  - `src/app/api/admin/parse-pdf/route.ts:3` does `import pdfParse from 'pdf-parse'` — that package has no default export → the PDF import route throws.
  - `src/app/sitemap.ts:55,63` reads `blog.imageUrl` from a `select: { slug, updatedAt }`.
- **Image sitemap: FIXED — but not the way I first described.** Next 14's sitemap serializer
  (`next/dist/build/webpack/loaders/metadata/resolve-route-data.js`) writes only
  `loc`/`lastmod`/`changefreq`/`priority` and **silently drops `images`**, so adding `imageUrl` to the
  `select` changed nothing (verified: 0 image entries before and after). Image entries now come from a
  dedicated `/image-sitemap.xml` route handler that emits the `image:` namespace by hand, advertised
  from robots.txt alongside `/sitemap.xml`. Verified: 8 `<url>` / 8 `<image:image>` on the dev server.
- **Sitemap gaps: FIXED.** `/gallery`, `/contributing`, `/monetization`, `/revenue`, `/operator`,
  `/intern` added (25 URLs now, was 19); static routes no longer get a build timestamp as
  `lastmod` — only DB-backed routes carry real dates.
- **robots.txt:** `robots.ts` used an `other` key that `MetadataRoute.Robots` has no slot for, so the
  `Content-Signal` line never shipped. Replaced with a `robots.txt` route handler; both sitemaps are
  advertised.
- **`parse-pdf` import: FIXED.** pdf-parse v2 exports a `PDFParse` class, not a default function, so
  `import pdfParse from 'pdf-parse'` made every PDF import throw. Rewritten to
  `new PDFParse({ data })` → `getText()` / `getInfo()` → `destroy()`. Verified against a generated
  valid PDF: text returned, page count 1, metadata read, no leak of the worker.
- **No tests, no CI** beyond GitLab mirroring.
- **`middleware.ts` logs every request** — edge log spam in production.
- **No security headers** — no CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, frame-ancestors ✅; HSTS lacks `includeSubDomains; preload` ✅.

## P3 — public site (live-verified)

- **Title template double-brands** ✅: `Blog - Oxiverse | Oxiverse`, `Research - Oxiverse | Oxiverse`, `System FAQ | Oxiverse | Oxiverse`. 15/18 routes.
- **`/blog` and `/research` have no H1 outside `<noscript>`** ✅ — the raw HTML's only `<h1>` sits inside the noscript block.
- **Zero keyboard focus indicators** 20/20 sampled controls; **no skip link**; footer text at 2.27:1–2.98:1 contrast (AA needs 4.5:1).
- **Card images request `w=3840`** for ~400 px slots.
- **Hero H1 fades in from ~30% opacity** — the LCP element is gated on hydration.

---

## CMS decision

### Recommended: stay custom for now; adopt Payload when you upgrade Next
**Payload CMS v3** is the only candidate that is MIT with no feature gates, Next-native (no second server, same Vercel project), and able to share your existing Supabase Postgres (in an isolated `payload` schema). It would replace all 10 hand-rolled admin screens with collections, drafts, versions, scheduled publish, field-level access and a media library with focal points.

**The blocker is real, not cosmetic** ✅ — verified peer ranges:
```
@payloadcms/next  next: >=15.2.9 <15.3 || >=15.3.9 <15.4 || >=15.4.11 <15.5 || >=16.4.5 <17
@payloadcms/ui    react: ~19.0.9 || ~19.1.10 || ~19.2.9 || ^19.3.1
```
You are on Next 14.2.35 + React 18.3.1. Adopting Payload means Next 15/16 + React 19, which drags `@react-three/fiber` 8→9 and `drei` 9→10 with it. Budget 4–6 weeks solo, ~40% of it the upgrade itself.

**Sequencing that respects that:** do P0 + the S-cheap P1 items now (≈2 days). They are worth doing regardless of which CMS you end up on, and they remove the reasons a new CMS would feel urgent. When Next 15/16 becomes necessary for other reasons, adopt Payload in the same push.

### Rejected (with the reason that matters)

| Option | Why not |
|---|---|
| **Directus** | Not open source — MSCL-1.0-GPL, source-available with a competing-use clause and license-key anti-circumvention. Also no multi-schema support, so it wants to own the schema Prisma uses. |
| **Outstatic** | FSL-1.1-ALv2 — non-compete source-available, not OSI. And no database by design. |
| **Sanity** | Proprietary backend, no self-host at any price, hard free-tier caps (2 datasets / 20 seats / $299-per-mo quota bump). Baseline only. |
| **Strapi v5** | MIT core is fine, but its own docs say it is unsuitable for serverless; Live Preview / Releases / Content History / Review Workflows are Growth–Enterprise gated. |
| **Ghost** | MySQL-only, ships its own frontend — replaces Vercel rather than feeding it. |
| **Keystone 6** | `lists` owns the schema and generates Prisma — replaces your schema instead of reusing it; admin needs its own always-on server. |
| **Tina / Decap / Sveltia** | Git-file CMSes: source of truth leaves Postgres, so banners, redirects and newsletter uniqueness get re-implemented in app code. Good editors, wrong data model. Decap/Sveltia remain viable if blog posts ever become plain Markdown. |
| **Contentlayer** | Unmaintained — last release June 2023. Use velite/Fumadocs if an MDX layer is ever wanted. |

## Order of work

1. P0 four fixes (~2.5 h total) — the only items with security/data-loss consequences.
2. Admin list pagination, redirects UI, kill the roadmap JSON write, add `revalidatePath` where missing (≈half day).
3. Sitemap: include the six missing routes, real `lastmod`, restore image entries (≈1 h). Ship it with the `parse-pdf` import fix.
4. Turn off `ignoreBuildErrors`, fix the 36 `tsc` errors, add a CI workflow running `tsc --noEmit` + lint (≈1 day). This is what stops the next sitemap-class bug from shipping silently.
5. Accessibility pass: focus rings, skip link, contrast, H1s, email-input label (≈1 day).
6. Revisions + status enum + draft preview (≈3–4 days) — only if a second editor appears.
7. Payload — bundled with the Next 15/16 upgrade, not before.
