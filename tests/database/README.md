# Isolated database checks

These SQL checks are for a disposable local PostgreSQL database, **never the connected project database**.

## Catalog performance
Load the catalog foundation and the search function/index section from `0008_scalable_catalog_search.sql` into an isolated PostgreSQL instance with `anon`, `authenticated`, `service_role`, an `auth.uid()` stub, and the `extensions` schema. Run `catalog-performance.sql`. It creates 10,000 synthetic products and 30,000 translations and exercises the customer `anon` policies. Delete the local instance after the run.

Observed 2026-12-03, single warm run, local PostgreSQL (not an HTTP load test):

| Search | Rows matching | Rows returned | Time |
| --- | ---: | ---: | ---: |
| Featured, page 1 | 10,004 | 24 | 91.5 ms |
| Georgian title | 10,000 | 24 | 195.8 ms |
| Model X123 | 11 | 11 | 154.9 ms |
| Brand + price + stock + specification | 156 | 24 | 13.0 ms |
| Offers, name sort, page 80 | 2,004 | 24 | 18.8 ms |
| Descending price, page 400 | 10,004 | 24 | 153.8 ms |

Count, Georgian search, model search and combined-filter assertions passed. These numbers do not establish production concurrency, network latency or cold-start performance.

## Administration rules
Load the admin foundation, the corrected import functions, and migrations 0010–0016 in the isolated instance. Set `auth.uid()` to an isolated test administrator with an admin role. Run `admin-rules.sql` as that administrator. It rolls back all test rows and asserts incomplete import rejection, identifier conflict classification, primary image selection/fallback, pricing formulas and stale approval rejection.

## Actual supplier workbook
The uploaded seven-sheet Megatechnica workbook was parsed with the production browser parser, then staged in the isolated instance and run through classification, approval, commit and rollback:

- 794 nonblank rows; 750 embedded hyperlinks.
- Sheets: 91, 89, 90, 87, 132, 72 and 233 rows.
- 50 invalid rows; comparison: 743 new, 50 invalid, 1 duplicate.
- 743 approved rows committed to isolated draft master/supplier records; 51 not applied.
- Rollback restored all 743 supplier records, skipped none; the encompassing transaction was rolled back.
- Parser found 3 repeated keys including invalid rows; SQL duplicate classification excludes invalid rows, hence 1 actionable duplicate.
- No actual workbook rows were imported into production.

## Commerce rules
`tests/isolated/commerce.sql` runs only against a disposable local PostgreSQL schema loaded without business records. It asserts guest cart merge, 18% VAT extraction, net profit, delivery fees, retail and approved corporate order snapshots, duplicate retry return, stale-price and unavailable-product rejection, historical-price preservation, stale administrator edit rejection, payments, dashboard metrics and cross-customer denial. The 2026-12-03 run passed all assertions. The connected project database contained zero orders after verification.

## Browser checks
A temporary test administrator and temporary draft product verified two-image upload, primary selection, reordering and replacement, both preview images rendering after reload, a target-margin rule (cost 80 → proposed price 100), approval and updated price, real AI Georgian translation saved/read after reload, real supplier-file enrichment suggestions with sources, and suggestion approval removing it from pending review. Phone checks at 390×844 found no page overflow on pricing, translations or enrichment. Temporary database rows and storage files were removed afterwards.

Not yet verified: a real supplier website/image acquisition, simultaneous admin edits, public photo serving after actual publication, production-scale concurrent load. Public photo access is tested structurally through its published-gallery gate; draft images stay private.
