# Journal: uploaded files

Files added in the Project Log (`/journal`) are kept in one of two places
(`functions/api/journalFiles.ts`):

| | Where | Largest file |
|---|---|---|
| R2 bucket connected (`JOURNAL_FILES`) | Cloudflare R2 | 100 MB |
| no bucket connected | the D1 database `FEEDBACK_DB`, as text | 8 MB |

The page asks the server which limit applies, so nothing else has to change
when the bucket is connected. Files uploaded before that stay in the database
and keep opening as before.

100 MB is also the most that Cloudflare accepts in one request on the Free and
Pro plans. Larger files would have to be uploaded in parts.

Images over 8 MB can be kept in the journal, but not sent to Zotero as a figure.

## Connecting the bucket (once)

1. In the Cloudflare dashboard open **R2** and turn it on, if it isn't yet
   (it may ask for a payment method; see R2's pricing for the free allowance).
2. Create two buckets, both private (no public access):
   `asciia-journal-files` and `asciia-journal-files-preview`.
3. Deploy with both `r2_buckets` blocks in `wrangler.jsonc` (production, and
   `previews`). They are switched on since 22 December 2026.

Do step 3 only after step 2: a deploy that names a missing bucket can fail.

Once files are in R2, keep the binding: without it those files cannot be
opened. They are not lost, and open again when the binding is back.

## Locally

`pnpm dev` and `vite preview` keep the files in `.dev-r2/` (not committed).
