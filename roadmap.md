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
- [ ] Pricing follow-up: editable rules, descendant-category matching, change-impact recalculation, stale cost/rule detection and approval audit details.
- [x] Translation workspace: ka/en/ru columns, missing/unapproved filters, paged search, manual edits, individual/bulk approval, selected AI translation, approved-language preservation. Real Georgian AI save/read verified.
- [ ] Translation follow-up: source provenance per generated translation, concurrent-edit protection and durable large batch jobs.
- [x] AI enrichment foundation: supplier rows/product links, quoted specification verification, multilingual description suggestions, sourced image candidates, individual approve/reject and private admin checks. Real supplier-file AI suggestions and approval verified.
- [ ] AI enrichment follow-up: verified supplier-web acquisition, optimized acquired-image thumbnails, brand/model/category/SEO suggestions, bulk runs, usage estimates, durable progress, transactional concurrent-safe approvals and stricter source-network safeguards.
- [x] Full Megatechnica workbook in isolated database: 7 sheets, 794 rows, 750 hyperlinks; 743 approved commits and 743 rollbacks, 50 invalid, 1 actionable duplicate. Production untouched.
- [x] Import reliability foundation: sequential chunk uploads, same-file restaging after interruption, complete-file review/commit guard, identifier conflicts and cross-row identifier duplicates. Isolated rule tests passed.
- [ ] Import follow-up: row-level resume, simultaneous-upload locking, explicit incomplete-sheet acknowledgement and identifier-conflict resolution UI.
- [x] Isolated 10,000-product/30,000-translation catalog check as anon: correct counts/filtering/pagination; 13–196 ms for six tested searches.
- [ ] Performance follow-up: production-like concurrent HTTP load and cold-start tests.
- [ ] Phase 5: supplier API connector — waits for supplier API documentation.
- [ ] Phase 6: carts and orders — explicitly on hold until user authorizes; customer/company admin and emails remain later work.
- [ ] Phase 7: website content management (banners, pages, SEO) and full QA.

- [ ] Verify GitHub remote synchronization — platform sync status and repository URL are not exposed to the agent. Latest changes are committed locally for platform sync.
