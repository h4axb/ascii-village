# Feature-branch previews (Cloudflare Workers Builds)

Every push to a branch other than `main` builds a **preview version** of the
Worker. A preview version never takes production traffic, and it runs
without the production database and without the AI and Zotero keys.

## What was wrong

- Pushes to `main` built fine. Every non-production branch failed for **both**
  Workers (`asciia-bay-2` and `island-preview`).
- The `<REPLACE_ME>` placeholders are **not in this repository**, nor anywhere
  in its git history. They are set in the Cloudflare dashboard, in the build
  settings for non-production branches (deploy command, build variables or
  Worker variables). Remove them there (see "Dashboard setup" below).
- The repository had no preview configuration at all. A non-production build
  would have uploaded a version with **production's bindings**, including the
  production D1 database `asciia-feedback`.
- `island-preview` is built from `wrangler.review.jsonc`. A non-production
  command without `--config wrangler.review.jsonc` reads `wrangler.jsonc`
  instead, which describes a different Worker (`asciia-bay-2`).

## What a preview gets

`wrangler.jsonc`, `env.preview`, uploaded with
`npx wrangler versions upload --env preview`:

| | Production (top level) | Preview (`env.preview`) |
|---|---|---|
| Worker | `asciia-bay-2` | `asciia-bay-2`: a new version, not deployed |
| Static files | `ASSETS` → `dist/` | `ASSETS` → `dist/` |
| D1 `FEEDBACK_DB` | `asciia-feedback` (production data) | **none**: the data APIs answer 503 |
| `DEPLOY_ENV` | not set | `"preview"` |
| `STUDY_FAKE_AI`, `ZOTERO_FAKE` | not set | `"1"`: made-up answers, no keys needed |
| Dashboard text vars (`keep_vars`) | kept | kept. `keep_vars` can only be set at the top level. These vars are not secrets. |
| Secrets | all | see below |

**Secrets:** Cloudflare gives a Worker's secrets to every version of it,
previews included. So `worker/index.ts` (`previewSafe`) drops the AI keys
(`asciia-bay-crafting`, `LLM_API_KEY`), `ZOTERO_API_KEY` and any D1 binding
when `DEPLOY_ENV` is `"preview"`. A preview cannot spend production keys or
reach production data, even if a branch's config binds them by mistake. The
site lock stays on: previews ask for the same dashboard password
(`FEEDBACK_ADMIN_TOKEN`), so they are not public.

`island-preview` (`wrangler.review.jsonc`) has no bindings, vars or secrets.
Its preview versions need nothing extra.

## Dashboard setup (manual, one time)

**Workers & Pages → asciia-bay-2 → Settings → Build:**

1. **Build command:** `npm run build` (unchanged)
2. **Deploy command:** `npx wrangler deploy` (unchanged, production)
3. **Non-production branch deploy command**, as one line:

   ```sh
   grep -q '"DEPLOY_ENV": "preview"' wrangler.jsonc || { echo "This branch predates the preview config: merge main into it"; exit 1; }; npx wrangler versions upload --env preview
   ```

   The guard is needed. On a branch from before this change, `--env preview`
   only prints a warning, then falls back to the top-level config with the
   **production database**. The guard makes such a branch fail instead.
4. **Build variables:** delete every variable whose value is `<REPLACE_ME>`.
   This build needs no variables. **Never** add `VITE_LLM_API_KEY` here: Vite
   writes `VITE_*` values into the public JavaScript.
5. **Variables and secrets** (Settings → Variables): also delete any
   `<REPLACE_ME>` value there. Leave the real production secrets as they are.
6. **Branch control:** production branch `main`. Turn on
   "Builds for non-production branches".
7. **Preview URLs** (Settings → Domains & Routes): turn them on. Each branch's
   version then gets its own `…-asciia-bay-2.<account>.workers.dev` link.

**Workers & Pages → island-preview → Settings → Build:** do **one** of these:

- **Recommended:** turn off "Builds for non-production branches". This Worker
  is the developer's review link for `main`, so branch builds add nothing.
- Or keep them on and set:
  - Build command: `npm run build:review`
  - Non-production branch deploy command:
    `npx wrangler versions upload --config wrangler.review.jsonc`

In both Workers, also delete any build variable whose value is `<REPLACE_ME>`.

## Future branches

The preview configuration lives in `wrangler.jsonc` on `main`:

- **New branches** created from `main` have it.
- **Branches older than this change** fail their preview build with the
  message "merge main into it", because of the guard. Merge or rebase `main`
  to fix them.

## Optional: a preview database (needs approval)

Previews have no database on purpose. If a preview should store feedback or
sessions, give it a separate database. **Never** use production's
`database_id`.

```sh
npx wrangler d1 create asciia-feedback-preview
```

Then, in `wrangler.jsonc` under `env.preview`:

1. Uncomment `d1_databases` and paste the new id.
2. Add `"PREVIEW_OWN_DB": "1"` to `vars`. Without it, the Worker ignores the
   binding.

The tables are created on first use (`ensureSchema` in
`functions/api/session.ts`). `worker/feedback.sql` holds the feedback tables.

## Checking it locally

```sh
npm run build
npx wrangler versions upload --dry-run --env preview   # bindings: ASSETS + 3 vars, no D1
npx wrangler deploy --dry-run                          # production: ASSETS + FEEDBACK_DB, as before
```
