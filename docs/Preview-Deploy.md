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

## What a Preview gets

### `asciia-bay-2` (`wrangler.jsonc`)

A Preview's bindings and vars come **only** from the `previews` block and the
dashboard's Preview base config. Nothing from the production part of the file
is carried over.

| | Production (top level, unchanged) | Preview (`previews`) |
|---|---|---|
| Static files | `ASSETS` → `dist/` | `ASSETS` → `dist/` |
| D1 `FEEDBACK_DB` | `asciia-feedback` (production data) | `asciia-feedback-preview`, the isolated **test** database |
| Other storage (KV, R2, …) | none | none |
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
  R2 bucket, …), or has no resource id. Until the test database's id is filled
  in, every Preview stops here, with instructions;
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

### The test database and the Preview secret (needs your go-ahead)

Both create or change resources in the Cloudflare account. They are **not**
production resources, but run them yourself or approve them first:

1. Create the test database once:

   ```sh
   npx wrangler d1 create asciia-feedback-preview
   ```

   Paste the printed `database_id` into `wrangler.jsonc` →
   `previews.d1_databases` (the commented line), and merge that into `main`.
   The tables are created on first use.
2. Set the Preview-only lock password in the Preview base config:

   ```sh
   npx wrangler preview base-config secret put FEEDBACK_ADMIN_TOKEN
   ```

   Add no AI or Zotero keys there. Previews answer from fake data
   (`STUDY_FAKE_AI`, `ZOTERO_FAKE`).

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
npx wrangler deploy --dry-run          # production: ASSETS + FEEDBACK_DB (asciia-feedback), as before
```

`npx wrangler preview` itself needs a Cloudflare login and deploys a real
Preview. It never deploys production.
