# Journal: uploaded files

Files added in the Project Log (`/journal`) are kept in one of two places
(`functions/api/journalFiles.ts`):

| | Where | Largest file |
|---|---|---|
| KV namespace connected (`JOURNAL_FILES`) | Cloudflare KV | 25 MB |
| none connected | the D1 database `FEEDBACK_DB`, as text | 8 MB |

The page asks the server which limit applies. Files uploaded before KV was
connected stay in the database and keep opening as before.

25 MB is the most KV takes per file. Put larger files (videos, long
recordings) in a cloud drive and add the link to the entry ("Add link").
Images over 8 MB can be kept in the journal, but not sent to Zotero as a figure.

R2 would take larger files, but needs a payment method on the account, so it
was not used.

## The namespaces

Both were created in the dashboard (**Storage & Databases → KV**) with the
jurisdiction **EU**: the files are stored in the EU, temporary copies in
Cloudflare's cache can be elsewhere. This cannot be changed afterwards.

| Namespace | Used by |
|---|---|
| `asciia-journal-files` | the live site |
| `asciia-journal-files-preview` | Worker Previews (test files only) |

Their ids are in `wrangler.jsonc`. Keep the binding: without it the files in
KV cannot be opened. They are not lost, and open again when it is back.

When KV refuses a file (the plan's space or daily writes are used up), the
upload shows the reason and nothing is saved.

## Locally

`pnpm dev` and `vite preview` keep the files in `.dev-kv/` (not committed).
