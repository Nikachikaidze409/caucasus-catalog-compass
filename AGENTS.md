<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture

- Use TanStack Start server functions for app-internal work and server routes for external callbacks; the deployed runtime does not support new Supabase Edge Functions.
- Separate supplier/master data from a customer-safe publication layer; public catalog queries must never join private supplier information.
- Keep localized interface dictionaries separate from database-managed catalog translations; changing locale must preserve validated discovery context.
- Build spreadsheet and future API acquisition into one staged comparison/review/approval pipeline; this avoids divergent safety rules between sources.
- Seed preview collections in migrations and tag them explicitly; never make mock arrays the live catalog source or allow unapproved preview rows into real orders.

## Linting

The `lint` script runs ESLint, then Oxlint with the strict rule set in
`tools/oxlint/strict.ts`, which `oxlint.config.ts` loads. Run it after
changing code and fix each finding in the code: do not disable a rule, add an
ignore, or add a cast to make it pass. The set is stricter than a usual React
setup: no `as` casts, `any` or `console`; named imports, not `import * as`;
return types on exports; braces on every `if`; explicit conditions
(`value !== null`, not `value`). Some rules read types, so fix type errors
first. `oxlint.config.ts` turns off the rules the starter files and
`src/components/ui/` break as shipped: add nothing to those lists. Oxlint
skips the files Lovable Cloud and Lovable Auth generate under
`src/integrations/`. Both tools skip the Lovable Emails files
(`src/routes/lovable/email/`, `src/routes/email/unsubscribe.ts`,
`src/lib/email-templates/`), companion apps (`expo/`, `mobile/`, `desktop/`),
`.lovable/` and agent tooling folders. The script reports ESLint errors only;
formatting is a warning, which `bunx eslint .` shows and `bunx eslint --fix .`
applies. Oxlint runs only after ESLint passes. When Lovable reports a `lint`
build error, that is this script failing after your last edit. The rules
belong to this project, so change one only when the user asks for a different
standard. Only Oxlint loads `tools/oxlint/`, `@cloudflare/oxlint-config`,
`@oxlint/plugins` and `oxlint-tsgolint`, so keep them even when a tool reports
them unused.

## Admin and import pipeline

- Import matching, commit, rollback and publish logic lives in SQL functions guarded by `require_admin()`; keep the UI thin so every path runs the same transactional checks.
- Spreadsheet parsing stays in the browser (`src/lib/import-parser.ts`) to avoid server memory and time limits on large workbooks.
- Supplier-owned master fields are overwritten by imports only when `field_ownership` has no lock; manual admin edits create locks.

- Storefront listing/search goes through the `search_catalog` SQL function and product pages load by slug; never load the full catalog into the browser (it must scale to tens of thousands of products).
- Commerce pricing and order creation run in transactional SQL with server-owned prices, VAT/cost snapshots and idempotency; customer responses never include supplier costs or profit.

## Admin localization
- Admin UI text goes through `useAdminI18n().t()` with keys from `src/lib/admin-i18n.ts` (English source text → Georgian); TypeScript rejects keys without a Georgian value, so every new admin module is bilingual from the start.
- Admin language (ka default, en) is stored per administrator in `admin_preferences`, independent of the storefront `$locale`.
- Database error messages and stored import warnings are translated at display time with `tx()`; add new server messages to the dictionary.
- Admin language: `admin_preferences` row is authoritative; localStorage (`cet-admin-locale[:userId]`) is only a fallback that is synced back, so a failed save never loses the choice.

## Product workflow extensions
- Store gallery originals and thumbnails in private storage; publish only customer-safe gallery identifiers, serving stable image URLs only for published gallery entries, so draft photos never become public.
- Retire replaced/removed gallery images instead of deleting their storage bytes, so an existing published gallery remains unchanged until republication.
- Calculate rule-based prices in SQL into review proposals; explicit admin approval writes master prices and rejects changed price baselines, so storefront prices never change automatically.
- Generate AI proposals only on admin actions through authenticated server functions; validate quoted specification values against the claimed source and retain sourced review records, so generated facts cannot silently replace approved data.
- Generate AI contracts under `.lovable/ai-gateway` and include them through the type-only bridge; generated declarations remain unmodified and project lint rules remain unchanged.
- Run synthetic catalog and import tests against a disposable local PostgreSQL instance, never seed performance products in the project database, so production catalog records remain untouched.
- Admin writes that can race (product save, rule edit, import row correction, price approval) go through SQL functions that compare an expected version and raise on mismatch, so a stale browser can never overwrite another admin.
- Bulk AI runs only as admin-approved `ai_jobs` processed one item per scheduled run under a lease; outbound supplier fetches go through `source-fetch.server.ts` (public DNS only, no redirects, size-capped).
