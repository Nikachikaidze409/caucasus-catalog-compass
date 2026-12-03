# Platform roadmap

- [x] Phase 1: architecture, preview catalog, multilingual storefront.
- [x] Phase 2 foundation: registration, sign-in, recovery, private profile, protected roles.
- [x] Phase 3/4 core: /admin console (dashboard, suppliers, products, categories, brands, pricing, settings, activity), spreadsheet import (all sheets, embedded links, mapping templates), matching, review workspace, commit, history/CSV/rollback, field locks, publishing.
- [ ] First administrator: invitation set for mariam@caucasustrading.com — waits for her to register and confirm her email.
- [x] Scalable storefront: server-side search, brand/category+subcategory/price/availability/specification filters, sorting, pagination, product-by-slug, indexes.
- [x] Verified: admin role is granted to mariam@caucasustrading.com only once her email is confirmed.
- [x] Admin panel in Georgian (default) and English with switcher; all pages translated.
- [x] Admin language remembered across reload, navigation and sign-in (profile + browser fallback); approved financial terminology applied; mobile admin navigation fixed.
- [x] Product photo galleries: upload, primary, reorder, replace, soft removal, WebP originals/thumbnails, stable published-only image endpoint and storefront gallery. Browser-tested draft flow; public publication flow still needs verification.
- [x] Pricing rule foundation: supplier/brand/category/product/cost range, fixed profit/markup/target margin, priorities, rounding, proposals, manual override flags, explicit approval and stale-price rejection.
- [x] Pricing completion: editable version-checked rules, category/subcategory inheritance, deterministic conflict order, bulk profitability preview, stale product/cost/rate/rule rejection, manual prices preserved. Isolated tests passed.
- [x] Translation workspace: ka/en/ru columns, missing/unapproved filters, paged search, manual edits, individual/bulk approval, selected AI translation, approved-language preservation. Real Georgian AI save/read verified.
- [ ] Translation follow-up: source provenance per generated translation, concurrent-edit protection and durable large batch jobs.
- [x] AI enrichment foundation: supplier rows/product links, quoted specification verification, multilingual description suggestions, sourced image candidates, individual approve/reject and private admin checks. Real supplier-file AI suggestions and approval verified.
- [x] AI enrichment completion: category and ka/en/ru SEO suggestions, durable admin-approved bulk jobs (estimate, progress, pause, cancel, retry; one product per 5-minute run), atomic approvals, validated supplier-image acquisition with optimized thumbnails and private provenance, public-DNS/no-redirect/size-limited source fetching.
- [ ] Verify end to end in the running app: a real supplier image acquisition, a scheduled bulk job completing, and a newly published photo loading on the storefront.
- [x] Full Megatechnica workbook in isolated database: 7 sheets, 794 rows, 750 hyperlinks; 743 approved commits and 743 rollbacks, 50 invalid, 1 actionable duplicate. Production untouched.
- [x] Import reliability foundation: sequential chunk uploads, same-file restaging after interruption, complete-file review/commit guard, identifier conflicts and cross-row identifier duplicates. Isolated rule tests passed.
- [x] Import diagnostics: issue report (worksheet, row, model, error, suggested correction), audited row correction with immediate revalidation, idempotent staging with single-uploader lock. Megatechnica: all 50 invalid rows have a promotional price but no regular purchase price; duplicate is TV row 55 vs TV row 46 (SAMSUNG QE65S90FAEXRU).
- [x] Rollback skips any supplier record changed by a later import or manual edit (isolated test passed).
- [ ] Megatechnica corrections: waits for supplier-confirmed regular prices for the 50 rows and a decision on TV rows 46/55.
- [x] Isolated 10,000-product/30,000-translation catalog check as anon: correct counts/filtering/pagination; 13–196 ms for six tested searches.
- [ ] Performance follow-up: production-like concurrent HTTP load and cold-start tests (10k isolated database test from the previous phase stands; not re-run this phase).
- [ ] Phase 5: supplier API connector — waits for supplier API documentation.
- [ ] Phase 6: carts and orders — explicitly on hold until user authorizes; customer/company admin and emails remain later work.
- [ ] Phase 7: website content management (banners, pages, SEO) and full QA.

- [ ] Verify GitHub remote synchronization — platform sync status and repository URL are not exposed to the agent. Latest changes are committed locally for platform sync.
