# Multilingual retail platform architecture

## Delivery boundaries

The first increment delivers the public discovery experience and a database-backed preview collection, not a production-ready store. Authentication is held pending the profile answer. The supplier workbook is absent. No API contract, checkout service, administrator identity or email configuration is invented.

Use TanStack Start, React, TypeScript, Tailwind and Lovable Cloud. Shopify was skipped. No payment gateway or payment capture is included. Server work uses Start server functions and server routes rather than new Edge Functions.

## Data boundaries

1. **Supplier source layer (admin only):** suppliers, supplier_products, supplier_import_templates, supplier_import_jobs, supplier_import_rows, supplier_import_history and supplier_api_connections. Retain original values and embedded source hyperlinks; private import files live in a private bucket.
2. **Master layer (admin only):** products, product_supplier_relations, field_ownership, price_rules and product_change_logs. One master product may link to multiple supplier records. Manual pricing and approved fields remain locked across imports.
3. **Publication layer:** store_products, category records and localized content. Published rows contain only approved customer-safe information, never supplier associations, costs, source URLs or warehouse metadata. Public reads project explicit fields.

Publication uses a transactional server-validated operation. Preview collection rows are tagged explicitly and cannot be submitted as real orders until approved for sale.

## Schema blueprint

| Area | Tables and principal relations |
| --- | --- |
| Identity | profiles (auth user FK), user_roles (separate protected auth user FK), companies and company_members (profile references) |
| Catalog | brands; categories (self-referencing parent, slug, order); category_translations (category + locale unique); store_products (brand, category, unique slug/SKU, public selling/previous price, image, publication/demo state); product_translations (product + locale unique); product_images; attributes and values |
| Sourcing | suppliers; supplier_products (supplier + external identifier unique); products; product_supplier_relations (master + supplier record unique); supplier_import_templates (mapping/version); supplier_import_jobs; supplier_import_rows (raw/normalized/current/proposed, decision, errors); supplier_import_history |
| Governance | field_ownership (entity + field + locale unique, source, approval); price_rules (scope, priority, markup or fixed); product_change_logs; activity_logs |
| Commerce | carts (owner); cart_items (cart + published product unique, positive quantity); orders (unique order number, owner, immutable customer/delivery snapshot, status); order_items (immutable SKU/title/unit-price/quantity snapshots) |
| Content | banners; homepage_sections; website_pages; website_settings; translations; email_settings |

Use UUIDs, timestamps, foreign-key indexes, appropriate uniqueness and immutable snapshots. Money is numeric with two decimal places in GEL. Add grants immediately after every table, then enable RLS and narrowly scoped policies. Only profiles and user_roles reference auth.users; other owner fields reference profiles or plain UUIDs.

## Authorization

- Anonymous visitors can read customer-safe published catalog/content only.
- Customers can read/edit their profile and cart, and read their own orders. Company access requires membership, not a client-supplied company ID.
- Admin roles never come from user metadata or registration. Every sensitive server function validates the role through the caller's authenticated database client before privileged work.
- Private supplier/import/governance tables receive no anonymous grants or policies. Admin UI gating is not the security boundary.
- Private image/import buckets use scoped Storage policies; published product media is separated from private source files.

## Public routing and localization

`/` serves the Georgian storefront. Localized content lives under `/ka/`, `/en/`, `/ru/` using a locale route layout and index leaf, plus products and detail routes. Search/filter state remains in validated URL search parameters; changing language preserves those values and the product slug. Shared shell lives around the root Outlet. Every leaf owns localized title, description and social metadata. Central typed terminology dictionaries handle interface copy; database translations handle editable business content.

## Import pipeline

Acquire → parse all sheets/hyperlinks → map supplier template → normalize → identify → compare → optional sourced AI enrichment → editable review → explicit approval → transactional commit → durable report.

Identification priority: supplier external ID, supplier SKU, barcode, exact normalized brand/model. Similar names alone never merge. Uncertain matches require review. Missing spreadsheet rows flag review and never delete records. Only approved valid included rows commit; public prices and manually approved fields cannot be overwritten by supplier-owned data.

Field decisions and before/after versions are retained for safe rollback. Commit checks that the comparison baseline is still current, rejecting stale previews. Idempotent job keys prevent duplicate commits. Larger jobs use durable chunk staging with a final atomic publication boundary rather than partially publishing processed chunks.

The future API adapter outputs the same normalized supplier rows and enters the identical review/approval pipeline. It remains disabled until documented credentials, authentication, endpoints and response contracts are supplied. Secrets are platform-managed server secrets, never browser fields or frontend storage.

## AI and external acquisition

AI results are drafts with source/confidence and review markers. Never invent specifications. External acquisition validates HTTPS hosts against approved supplier domains, rejects private/link-local/loopback addresses, handles redirects manually with revalidation, and limits response size/time/content type. Image acquisition respects permitted use and records provenance. Imported images move into owned storage; no permanent supplier hotlinks.

## Orders and notifications

Guest carts use browser storage and merge into private authenticated cart rows after sign-in. Order submission verifies published availability and approved database prices, validates customer/company/delivery inputs, snapshots items and totals, generates a unique order number, and clears the cart atomically. A per-customer idempotency key makes repeated submission return the original order. No online payment step exists; administrators record payments separately.

Selling prices are VAT-inclusive at 18% by default. Net = gross / 1.18 and VAT = gross × 18 / 118; cost, profit, markup and margin use net amounts. Orders preserve VAT, delivery, price, cost, customer and product snapshots. Administrators can configure inclusive/exclusive pricing and pre-confirmation VAT exemptions. Self-pickup is free; unmatched delivery remains to be confirmed. Prioritized delivery rules cover customer type, city, region, category lineage, weight, dimensions, order value and free-delivery thresholds.

Statuses are New, Under review, Confirmed, Awaiting payment, Paid, Preparing, Ready for pickup, Shipped, Delivered, Completed and Cancelled. Customers see only their own customer-safe order detail; internal comments, costs and profit remain administrator-only. Concurrent admin updates compare the expected order version.

Feature-specific server functions will send fixed multilingual order templates only after order creation, using event-derived idempotency keys. The administrator recipient is configured as mariam@caucasustrading.com. Delivery is blocked until the sender email domain is configured and verified; no messages or DNS changes have been made. Notification failure must not falsely report that a valid order was never created. Marketing subscriptions are separate from order emails.

## Verification gates

Test exact privacy, pricing separation, ownership preservation, no-delete-on-missing, matching priority, duplicate prevention and approval rules. Import validation must include the actual seven-sheet Megatechnica workbook with hyperlink assertions. Exercise customer/admin flows with real authenticated sessions, confirm persisted results read back, deny cross-owner reads, and test desktop/mobile and all three locales before production claims.
## Implemented in phase 3/4

- Admin console at `/admin` (client-rendered). Access: `has_role(auth.uid(),'admin')`; every private table has an admin-only RLS policy, and pipeline functions call `require_admin()`.
- First admin: `admin_invitations` (no client access); a trigger on email confirmation grants the role. No hardcoded credentials.
- Tables: suppliers, supplier_products (supplier layer, unique supplier+match_key, `master_product_id` is the supplier↔master relation), products (master layer with selling prices, translations, image, preferred supplier), supplier_import_templates (versioned mappings), supplier_import_jobs (idempotency key = supplier + file SHA-256), supplier_import_rows (raw, hyperlinks, incoming, proposed, existing, classification, decision), supplier_import_history, field_ownership, activity_logs.
- Parsing happens in the browser with SheetJS (`src/lib/import-parser.ts`); the database functions `classify_import_job`, `commit_supplier_import` (transactional, stale-preview check), `rollback_supplier_import` (skips records changed later) and `publish_master_product` do the rest.
- Publishing copies only customer-safe fields into store_products/product_translations; only approved translations are public.
- Product photos go to the private `product-images` bucket (public buckets are blocked on this project) and are served by long-lived signed links.

## Storefront catalog (phase 3/4 continuation)

- Listing uses the `search_catalog` SQL function (security invoker, so RLS limits it to published rows) for search, filters, sorting, brand counts and pages of 24; product pages load one row by slug. Subcategories are included when a parent category is chosen.
- `store_products.specs` holds customer-safe specifications copied on publish; trigram indexes back text search.
