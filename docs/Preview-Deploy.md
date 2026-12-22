# Feature-branch previews (Cloudflare Worker Previews)

Every push to a branch other than `main` creates or updates a **Worker
Preview**. A Preview is a branch of the Worker that never takes production
traffic. Cloudflare builds it with the dashboard's **Previews** build
settings (separate from **Production**). The deploy step runs
`npx wrangler preview`.

## Why previews failed with `<REPLACE_ME>`

`wrangler preview` needs a `previews` block in the Wrangler config. Without
one, Wrangler proposes a block built from the production config, puts
`<REPLACE_ME>` in place of every production resource (for example the D1
`database_id`), and stops. A `previews` block that still contains
`<REPLACE_ME>` is also refused:

> Your Preview configuration still contains <REPLACE_ME>. Replace it with a Preview-safe value before deploying.

Both configs now have a real `previews` block with no placeholders.

## Troubleshooting: "missing a `previews` block" after it was added

Cloudflare builds **the commit of the branch that was pushed** (or the commit
of the build you press "Retry" on), with that commit's own `wrangler.jsonc`.
A branch created before the `previews` block reached `main`, or a retry of an
old build, still has the old config, so `wrangler preview` stops with this
message, whatever `main` holds. The 2026-12-06 failure was such a build:
commit `c50900b` (`claude/softer-object-shadows`, branched before the config).

- New branches from the current `main` work.
- An old branch: merge `main` into it (or delete it if its work is merged).
- Don't retry builds of old commits; push the branch again instead.
- With the guarded deploy command (below), an old branch stops earlier with
  "Outdated branch: merge main…", which names the cause directly.

## What a Preview gets

### `asciia-bay-2` (`wrangler.jsonc`)

A Preview's bindings and vars come **only** from the `previews` block and the
dashboard's Preview base config. Nothing from the production part of the file
is carried over.

| | Production (top level, unchanged) | Preview (`previews`) |
|---|---|---|
| Static files | `ASSETS` → `dist/` | `ASSETS` → `dist/` |
| D1 `FEEDBACK_DB` | `asciia-feedback` (production data) | `asciia-feedback-preview` (`74ec9467-8b30-4a86-b676-6c523d4102bc`), the isolated **test** database |
| R2 `JOURNAL_FILES` (once connected, [Journal-Files.md](Journal-Files.md)) | `asciia-journal-files` | `asciia-journal-files-preview`, its own **test** bucket |
| Other storage (KV, …) | none | none |
| Vars | dashboard vars (`keep_vars`) | `DEPLOY_ENV=preview`, `PREVIEW_OWN_DB=1`, `STUDY_FAKE_AI=1`, `ZOTERO_FAKE=1` |
| Secrets | production secrets | the Preview base config's secrets only, see below |

**Secrets:** Previews never read production's secrets. Their secrets live in
the **Preview base config**, which all Previews share. Only one is needed:
`FEEDBACK_ADMIN_TOKEN`, the password for the site lock. Use a
**Preview-only** value, not the production one.

The Worker also guards against mistakes (`previewSafe` in `worker/index.ts`).
When `DEPLOY_ENV` is `preview`, it ignores any AI key (`asciia-bay-crafting`,
`LLM_API_KEY`) and `ZOTERO_API_KEY`, even if someone adds them to the base
config. It keeps the database only when `PREVIEW_OWN_DB` is `1`.

### `island-preview` (`wrangler.review.jsonc`)

The review build's Previews have no database, no keys and no other bindings,
just like its production. Its `previews` block holds only `DEPLOY_ENV`.

## Fail-closed check before every Preview deploy

`scripts/check-preview-config.mjs` runs right before `wrangler preview` (also
available as `npm run preview:check`). It stops the deploy (exit 1) when:

- the branch has no `previews` block (an outdated branch; merge `main` into it);
- anything still says `<REPLACE_ME>`;
- `previews.vars.DEPLOY_ENV` isn't `"preview"`;
- a Preview binding uses a **production** resource (same D1 id or name, KV id,
  R2 bucket, …), or has no resource id;
- `wrangler.preview-db.jsonc` (below) names any database other than the
  Preview's, or production's;
- a Preview var looks like a secret (`…KEY`, `…TOKEN`, `…SECRET`, …);
- a `VITE_*` build variable looks like a secret (Vite writes `VITE_*` values
  into the public JavaScript), or a secret-looking build variable's value
  appears in the built files.

Branches that are so old they lack the script fail too: the deploy command
checks that the script exists first.

## Dashboard setup (manual, one time)

### asciia-bay-2 → Settings → Build

- **Production** build settings: leave them exactly as they are
  (`npm run build`, then `npx wrangler deploy`).
- **Previews** build settings:
  - **Build command:** `npm run build`
  - **Deploy command:**

    ```sh
    ([ -f scripts/check-preview-config.mjs ] || (echo "Outdated branch: merge main to get the Worker Previews config"; exit 1)) && node scripts/check-preview-config.mjs && npx wrangler preview
    ```

  - **Build variables:** delete every `<REPLACE_ME>` value. Previews need no
    build variables. Never add `VITE_LLM_API_KEY` or any other `VITE_*` key.

### island-preview → Settings → Build

- **Production:** unchanged (`npm run build:review`, then
  `npx wrangler deploy --config wrangler.review.jsonc`).
- **Previews:**
  - **Build command:** `npm run build:review`
  - **Deploy command:**

    ```sh
    ([ -f scripts/check-preview-config.mjs ] || (echo "Outdated branch: merge main to get the Worker Previews config"; exit 1)) && node scripts/check-preview-config.mjs --config wrangler.review.jsonc --dist dist-review && npx wrangler preview --config wrangler.review.jsonc
    ```

  - Or turn Previews off for this Worker: it is the developer's review link
    for `main`, so branch builds add little.

### The Preview database: schema and migrations

`asciia-feedback-preview` (`74ec9467-8b30-4a86-b676-6c523d4102bc`) is
initialised from `migrations/preview/`. `0001_initial_schema.sql` holds every
table and index in its current shape: `worker/feedback.sql`, plus what the
Worker creates and extends on first use (`functions/api/*.ts`).

It is applied **only** through `wrangler.preview-db.jsonc`, a config that
knows no database but the Preview's. Wrangler's `d1` commands read the
top-level `d1_databases`, where `FEEDBACK_DB` is production's
`asciia-feedback`. So **never** run a `d1` command with `wrangler.jsonc` or the
binding name `FEEDBACK_DB` for Preview work.

```sh
npm run preview:db:migrate:local   # check on a local copy (.wrangler/state)
npm run preview:db:migrate         # apply to the remote Preview database (needs a Cloudflare login)
```

Both first run `check-preview-config.mjs --db-only`. It stops if the admin
config names production or doesn't match `previews.d1_databases`. Wrangler
records applied files in the Preview database's `d1_migrations` table, so
re-running is safe. A later schema change in `functions/api/*.ts` needs a new
numbered file in `migrations/preview/`.

Checked: the migration applies cleanly to a local copy (17 statements). The
API handlers then create or alter nothing (they find every table). On an
empty database, the same handlers produce exactly the same 16 tables and
indexes, column for column.

### Preview runtime variables and secrets

| Name | Where | Preview value | Why |
|---|---|---|---|
| `DEPLOY_ENV` | `previews.vars` | `preview` | the Worker drops the AI and Zotero keys (`previewSafe`) |
| `PREVIEW_OWN_DB` | `previews.vars` | `1` | keeps `FEEDBACK_DB`, the test database |
| `STUDY_FAKE_AI` | `previews.vars` | `1` | study translations without an AI key |
| `ZOTERO_FAKE` | `previews.vars` | `1` | journal sources from a made-up library |
| `FEEDBACK_ADMIN_TOKEN` | Preview base config secret | a **Preview-only** password | the site lock and the dashboard |
| `asciia-bay-crafting`, `LLM_API_KEY`, `ZOTERO_API_KEY` | not set | none | ignored on a Preview even if set |
| `VITE_*` keys | never | none | Vite puts them in the public JavaScript; the check stops the deploy |

Set the lock password once (your go-ahead; it is not a production resource):

```sh
npx wrangler preview base-config secret put FEEDBACK_ADMIN_TOKEN
```

Until it is set, Previews are locked: every page answers "locked", so they
fail closed.

## Future branches

The `previews` block, the check script and the pinned Wrangler
(`wrangler` 4.171.0 in `package.json`; `wrangler preview` needs 4.171 or
later) all live on `main`:

- New branches created from `main` have everything.
- Older branches stop at the check with "merge main". Merge or rebase `main`
  into them.

## Checking it locally

```sh
pnpm install
npm run build
npm run preview:check                  # the fail-closed check
npm run preview:db:migrate:local       # the Preview schema on a local copy
npx wrangler deploy --dry-run          # production: ASSETS + FEEDBACK_DB (asciia-feedback), as before
```

`npx wrangler preview` itself needs a Cloudflare login and deploys a real
Preview. It never deploys production.
