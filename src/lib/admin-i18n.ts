import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";

// Administration interface dictionary. Keys are the English text; every key must have a Georgian value.
// New admin modules add their strings here so both languages exist from the start.
export const adminLocaleSchema = z.enum(["ka", "en"]);
export type AdminLocale = z.infer<typeof adminLocaleSchema>;
export const defaultAdminLocale: AdminLocale = "ka";

const ka = {
  // Shell and navigation
  Dashboard: "მთავარი დაფა",
  Products: "პროდუქტები",
  Categories: "კატეგორიები",
  Brands: "ბრენდები",
  Suppliers: "მომწოდებლები",
  "Product imports": "პროდუქტების იმპორტი",
  "Import history": "იმპორტის ისტორია",
  Pricing: "ფასწარმოქმნა",
  Customers: "მომხმარებლები",
  Companies: "კომპანიები",
  Orders: "შეკვეთები",
  Website: "ვებგვერდი",
  Translations: "თარგმანები",
  "Activity logs": "აქტივობის ჟურნალი",
  Settings: "პარამეტრები",
  Soon: "მალე",
  "Operations console": "მართვის პანელი",
  "← View storefront": "← მაღაზიის ნახვა",
  "Admin panel language": "პანელის ენა",
  "Sign out": "გასვლა",
  "Administrator access required": "საჭიროა ადმინისტრატორის უფლება",
  "This account does not have permission to open the CET operations console.":
    "ამ ანგარიშს არ აქვს CET-ის მართვის პანელზე წვდომის უფლება.",
  "Return to the store": "მაღაზიაში დაბრუნება",
  "Main navigation": "მთავარი ნავიგაცია",
  // Common
  Previous: "წინა",
  Next: "შემდეგი",
  "Loading…": "იტვირთება…",
  "Saved.": "შენახულია.",
  Cancel: "გაუქმება",
  Edit: "რედაქტირება",
  "{from}–{to} of {total}": "{from}–{to}, სულ {total}",
  "Page {page}": "გვერდი {page}",
  "Not set": "არ არის მითითებული",
  Missing: "აკლია",
  Yes: "კი",
  None: "არ არის",
  Assigned: "მინიჭებულია",
  Active: "აქტიური",
  Inactive: "არააქტიური",
  Never: "არასდროს",
  Georgian: "ქართული",
  English: "ინგლისური",
  Russian: "რუსული",
  "Something went wrong. Please try again.": "დაფიქსირდა შეცდომა. გთხოვთ, სცადოთ თავიდან.",
  // Dashboard
  "Live figures from the CET catalog and supplier records.":
    "მიმდინარე მაჩვენებლები CET-ის კატალოგიდან და მომწოდებლების ჩანაწერებიდან.",
  "Master products": "ძირითადი პროდუქტები",
  "Published on store": "გამოქვეყნებული მაღაზიაში",
  "Draft products": "პროდუქტების მონახაზები",
  "Import rows awaiting review": "განსახილველი იმპორტის სტრიქონები",
  "Active suppliers": "აქტიური მომწოდებლები",
  "Missing images": "სურათის გარეშე",
  "Missing approved translations": "დამტკიცებული თარგმანის გარეშე",
  "Supplier price changes (30 days)": "მომწოდებლის ფასების ცვლილება (30 დღე)",
  "Recent imports": "ბოლო იმპორტები",
  "No supplier files imported yet.": "მომწოდებლის ფაილები ჯერ არ შემოტანილა.",
  "Start an import": "იმპორტის დაწყება",
  "{n} rows": "{n} სტრიქონი",
  // Planned modules
  "Future module": "დაგეგმილი მოდული",
  "This module is planned.": "ეს მოდული დაგეგმილია.",
  "No sample data is shown here on purpose.": "სანიმუშო მონაცემები აქ განზრახ არ არის ნაჩვენები.",
  "Customer accounts already register and manage their own profiles. The administrator customer directory is part of the next phase.":
    "მომხმარებლები უკვე რეგისტრირდებიან და თავად მართავენ პროფილებს. მომხმარებელთა ადმინისტრაციული რეესტრი შემდეგი ეტაპის ნაწილია.",
  "Company accounts are captured at registration. Company membership management comes with the commerce phase.":
    "კომპანიის ანგარიშები რეგისტრაციისას ფიქსირდება. კომპანიის წევრების მართვა დაემატება ვაჭრობის ეტაპზე.",
  "Order submission, status workflow and notifications are delivered in the commerce phase.":
    "შეკვეთის გაფორმება, სტატუსების მართვა და შეტყობინებები დაემატება ვაჭრობის ეტაპზე.",
  "Banners, homepage sections, legal pages and SEO editing are scheduled for the content-management phase.":
    "ბანერები, მთავარი გვერდის სექციები, სამართლებრივი გვერდები და SEO-ს რედაქტირება დაგეგმილია კონტენტის მართვის ეტაპზე.",
  "Translation management": "თარგმანების მართვა",
  "The translation workspace (Georgian, English and Russian side by side, missing-translation filters and approvals) is planned. Today translations are edited and approved on each product page.":
    "თარგმანების სამუშაო სივრცე (ქართული, ინგლისური და რუსული გვერდიგვერდ, გამოტოვებული თარგმანების ფილტრი და დამტკიცება) დაგეგმილია. ამჟამად თარგმანები რედაქტირდება და მტკიცდება თითოეული პროდუქტის გვერდზე.",
  "AI enrichment": "AI-ით გამდიდრება",
  "AI enrichment from supplier data and approved supplier links is planned. Every suggestion will show its source and need administrator approval.":
    "მომწოდებლის მონაცემებიდან და დამტკიცებული ბმულებიდან AI-ით შევსება დაგეგმილია. ყოველ შეთავაზებას ექნება მითითებული წყარო და დასჭირდება ადმინისტრატორის დამტკიცება.",
  // Brands
  "Brands are also created automatically when a product is published.":
    "ბრენდი ავტომატურადაც იქმნება პროდუქტის გამოქვეყნებისას.",
  "Brand name": "ბრენდის დასახელება",
  "Add brand": "ბრენდის დამატება",
  "Enter a brand name": "შეიყვანეთ ბრენდის დასახელება",
  "No brands yet.": "ბრენდები ჯერ არ არის.",
  // Settings
  "Internal configuration. These values are private.":
    "შიდა კონფიგურაცია. ეს მონაცემები კონფიდენციალურია.",
  "Exchange rates to GEL": "გაცვლითი კურსები ლართან მიმართებით",
  "Used to convert supplier purchase prices into lari for cost and margin calculations. Enter today's rates manually.":
    "გამოიყენება მომწოდებლის შესყიდვის ფასების ლარში გადასაყვანად თვითღირებულებისა და მარჟის გამოსათვლელად. შეიყვანეთ დღევანდელი კურსი ხელით.",
  "Save rates": "გაცვლითი კურსების შენახვა",
  // Pricing
  "Pricing management": "ფასწარმოქმნის მართვა",
  "Purchase cost versus selling price for the 200 most recently updated products. Confidential.":
    "შესყიდვის ფასი და გასაყიდი ფასი ბოლოს განახლებული 200 პროდუქტისთვის. კონფიდენციალურია.",
  Product: "პროდუქტი",
  "Total cost (₾)": "სრული თვითღირებულება (₾)",
  "Selling price (₾)": "გასაყიდი ფასი (₾)",
  Markup: "ფასნამატი",
  Margin: "მთლიანი მოგების მარჟა",
  "Gross profit": "მთლიანი მოგება",
  "Rule-based pricing (by supplier, brand, category, price range) is planned; today prices are set per product and are never changed automatically.":
    "ფასწარმოქმნის წესები (მომწოდებლის, ბრენდის, კატეგორიისა და ფასის დიაპაზონის მიხედვით) დაგეგმილია; ამჟამად ფასი თითოეულ პროდუქტზე ცალკე დგინდება და ავტომატურად არასდროს იცვლება.",
  "No products with prices yet.": "ფასიანი პროდუქტები ჯერ არ არის.",
  // Activity
  "Imports, rollbacks, publications and protected-field changes.":
    "იმპორტები, ცვლილებების გაუქმება, გამოქვეყნებები და დაცული ველების ცვლილებები.",
  "No activity yet.": "აქტივობა ჯერ არ დაფიქსირებულა.",
  // Categories
  "Categories and subcategories": "კატეგორიები და ქვეკატეგორიები",
  "Unlimited nesting. Names in Georgian, English and Russian.":
    "შეუზღუდავი იერარქია. დასახელებები ქართულ, ინგლისურ და რუსულ ენებზე.",
  "Top level": "ზედა დონე",
  "Add category": "კატეგორიის დამატება",
  Hide: "დამალვა",
  Show: "ჩვენება",
  "in {parent}": "— {parent}",
  "Slug: lowercase letters, numbers and hyphens":
    "Slug: მხოლოდ ლათინური პატარა ასოები, ციფრები და დეფისი",
  "Enter all three names": "შეიყვანეთ სამივე დასახელება",
  Position: "რიგითობა",
  "No categories yet.": "კატეგორიები ჯერ არ არის.",
  // Suppliers
  "Private supplier records. Never visible to customers.":
    "მომწოდებლების კონფიდენციალური ჩანაწერები. მომხმარებლებისთვის არასდროს ჩანს.",
  "Add supplier": "მომწოდებლის დამატება",
  "New supplier": "ახალი მომწოდებელი",
  "Edit supplier": "მომწოდებლის რედაქტირება",
  "Legal company name": "კომპანიის იურიდიული დასახელება",
  "Commercial name": "კომერციული დასახელება",
  "Identification number": "საიდენტიფიკაციო კოდი",
  "Contact person": "საკონტაქტო პირი",
  Email: "ელ. ფოსტა",
  Phone: "ტელეფონი",
  "Payment terms": "გადახდის პირობები",
  "Delivery terms": "მიწოდების პირობები",
  "Default currency": "ძირითადი ვალუტა",
  "Import method": "იმპორტის მეთოდი",
  "Excel / file import": "Excel / ფაილის იმპორტი",
  "Secret key / API integration — coming soon": "საიდუმლო გასაღები / API ინტეგრაცია — მალე",
  "Active supplier": "აქტიური მომწოდებელი",
  "Internal notes": "შიდა შენიშვნები",
  "Save supplier": "მომწოდებლის შენახვა",
  Supplier: "მომწოდებელი",
  Contact: "კონტაქტი",
  Currency: "ვალუტა",
  "Last import": "ბოლო იმპორტი",
  Status: "სტატუსი",
  "No suppliers yet.": "მომწოდებლები ჯერ არ არის.",
  "Legal name must be at least 2 characters.":
    "იურიდიული დასახელება უნდა შეიცავდეს მინიმუმ 2 სიმბოლოს.",
  "Enter a valid email address.": "შეიყვანეთ სწორი ელ. ფოსტის მისამართი.",
  "Enter a full website address starting with https://":
    "შეიყვანეთ ვებგვერდის სრული მისამართი, რომელიც იწყება https://-ით",
  "Check the highlighted values and try again.":
    "გადაამოწმეთ შეყვანილი მონაცემები და სცადეთ თავიდან.",
  // New import
  "New product import": "პროდუქტების ახალი იმპორტი",
  "Upload a supplier file. Nothing reaches the storefront until you approve it in the review workspace.":
    "ატვირთეთ მომწოდებლის ფაილი. მაღაზიაში არაფერი გამოჩნდება, სანამ განხილვის სივრცეში არ დაამტკიცებთ.",
  "Choose supplier…": "აირჩიეთ მომწოდებელი…",
  "File (XLSX, XLS or CSV)": "ფაილი (XLSX, XLS ან CSV)",
  "Secret key / API import: coming soon. It will be enabled once the supplier provides its API documentation and will use this same review pipeline.":
    "საიდუმლო გასაღებით / API-ით იმპორტი: მალე. ჩაირთვება, როცა მომწოდებელი API-ის დოკუმენტაციას მოგვაწვდის, და გამოიყენებს განხილვის იმავე პროცესს.",
  "Worksheets detected: {n}": "აღმოჩენილი ფურცლები: {n}",
  "{rows} rows · header on row {header} · {links} embedded links":
    "{rows} სტრიქონი · სათაური {header}-ე სტრიქონში · {links} ჩაშენებული ბმული",
  "Column mapping": "სვეტების შესაბამისობა",
  "Suggested from column names — review every mapping.":
    "შემოთავაზებულია სვეტების სახელების მიხედვით — გადაამოწმეთ თითოეული.",
  "Previously approved template v{v} applied — file structure is unchanged.":
    "გამოყენებულია ადრე დამტკიცებული შაბლონი v{v} — ფაილის სტრუქტურა არ შეცვლილა.",
  "Template v{v} applied where columns match. The file structure changed; check the mapping.":
    "შაბლონი v{v} გამოყენებულია შესაბამის სვეტებზე. ფაილის სტრუქტურა შეიცვალა; გადაამოწმეთ შესაბამისობა.",
  "The mapping is saved as a versioned template for this supplier.":
    "შესაბამისობა ინახება ამ მომწოდებლის შაბლონად, ვერსიის ნომრით.",
  "e.g. {sample}": "მაგ. {sample}",
  "Compare and open review": "შედარება და განხილვის გახსნა",
  "Choose a supplier and a file": "აირჩიეთ მომწოდებელი და ფაილი",
  "Map at least Brand, Model and Purchase price":
    "მიუთითეთ სულ მცირე ბრენდი, მოდელი და შესყიდვის ფასი",
  "Staging {n} rows": "მიმდინარეობს {n} სტრიქონის მომზადება",
  "Comparing with existing supplier and CET products":
    "მიმდინარეობს შედარება მომწოდებლისა და CET-ის არსებულ პროდუქტებთან",
  "Could not read this file. Check that it is a valid XLSX, XLS or CSV file.":
    "ფაილის წაკითხვა ვერ მოხერხდა. დარწმუნდით, რომ ეს არის სწორი XLSX, XLS ან CSV ფაილი.",
  // Import field labels
  Ignore: "იგნორირება",
  "Supplier product ID": "მომწოდებლის პროდუქტის ID",
  "Supplier SKU": "მომწოდებლის SKU",
  Barcode: "შტრიხკოდი",
  "Product name": "პროდუქტის დასახელება",
  Brand: "ბრენდი",
  Model: "მოდელი",
  "Supplier category": "მომწოდებლის კატეგორია",
  "Purchase price": "შესყიდვის ფასი",
  "Promotional purchase price": "შესყიდვის აქციის ფასი",
  "Stock / warehouse": "მარაგში ხელმისაწვდომობა / საწყობი",
  Specifications: "მახასიათებლები",
  "Product URL": "პროდუქტის ბმული",
  "Image reference": "სურათის მითითება",
  // Import row validation (parser messages)
  "Brand is missing": "ბრენდი მითითებული არ არის",
  "Model is missing": "მოდელი მითითებული არ არის",
  "Purchase price is missing or invalid": "შესყიდვის ფასი არ არის მითითებული ან არასწორია",
  "Promotional price is not lower than the regular price":
    "აქციის ფასი არ არის ჩვეულებრივ ფასზე დაბალი",
  "No product link": "პროდუქტის ბმული არ არის",
  // Import review
  "Import review": "იმპორტის განხილვა",
  "{sheets} worksheets · {rows} rows · status: {status}":
    "{sheets} ფურცელი · {rows} სტრიქონი · სტატუსი: {status}",
  "Re-run comparison": "შედარების თავიდან გაშვება",
  "Commit approved rows": "იმპორტის საბოლოო დადასტურება",
  "Apply all approved rows to supplier records? Store prices and published products are not changed.":
    "აისახოს ყველა დამტკიცებული სტრიქონი მომწოდებლის ჩანაწერებში? მაღაზიის ფასები და გამოქვეყნებული პროდუქტები არ შეიცვლება.",
  "Import committed: {details}. New master products are drafts until you set a selling price and publish them.":
    "იმპორტი საბოლოოდ დადასტურდა: {details}. ახალი ძირითადი პროდუქტები მონახაზად რჩება, სანამ გასაყიდ ფასს არ დაადგენთ და არ გამოაქვეყნებთ.",
  "All rows": "ყველა სტრიქონი",
  "New product": "ახალი პროდუქტი",
  "Existing — changed": "არსებული — შეცვლილი",
  "Existing — unchanged": "არსებული — უცვლელი",
  "Possible duplicate": "შესაძლო დუბლიკატი",
  "Uncertain match": "გაურკვეველი დამთხვევა",
  "Invalid or incomplete": "არასწორი ან არასრული",
  "Missing from latest file": "არ არის ბოლო ფაილში",
  "Search brand or model…": "ძებნა ბრენდით ან მოდელით…",
  "Any decision": "ნებისმიერი გადაწყვეტილება",
  "Approve selected ({n})": "მონიშნულის დამტკიცება ({n})",
  "Approve all pending in view": "ხილული მომლოდინე სტრიქონების დამტკიცება",
  New: "ახალი",
  Updated: "განახლებული",
  "Invalid / conflict": "არასწორი / კონფლიქტი",
  "Needs match decision": "საჭიროებს დამთხვევის გადაწყვეტას",
  Unchanged: "უცვლელი",
  "Select page": "გვერდის მონიშვნა",
  "Select row": "სტრიქონის მონიშვნა",
  Source: "წყარო",
  "Product (proposed name)": "პროდუქტი (შემოთავაზებული დასახელება)",
  "Promo purchase": "შესყიდვის აქციის ფასი",
  Stock: "მარაგები",
  Warnings: "გაფრთხილებები",
  Decision: "გადაწყვეტილება",
  "row {n}": "{n}-ე სტრიქონი",
  "Was: {value}": "იყო: {value}",
  "Supplier link": "მომწოდებლის ბმული",
  "Existing {value}": "არსებული {value}",
  "A similar CET product exists. Approving creates a separate product.":
    "მსგავსი CET-ის პროდუქტი უკვე არსებობს. დამტკიცებით შეიქმნება ცალკე პროდუქტი.",
  "Approve to mark as no longer supplied. Nothing is deleted.":
    "დაამტკიცეთ, რომ მოინიშნოს როგორც აღარ მოწოდებადი. არაფერი წაიშლება.",
  Approve: "დამტკიცება",
  Reject: "უარყოფა",
  Exclude: "გამორიცხვა",
  "No rows match these filters.": "ამ ფილტრებს არცერთი სტრიქონი არ შეესაბამება.",
  // Import history
  "Permanent audit of every supplier file, with downloadable results.":
    "მომწოდებლის ყველა ფაილის მუდმივი აუდიტი, შედეგების ჩამოტვირთვის შესაძლებლობით.",
  "Rollback finished: {details}. Records changed by later imports were left untouched.":
    "ცვლილებების გაუქმება დასრულდა: {details}. შემდგომი იმპორტებით შეცვლილი ჩანაწერები ხელუხლებელი დარჩა.",
  Date: "თარიღი",
  "Supplier / file": "მომწოდებელი / ფაილი",
  Sheets: "ფურცლები",
  Rows: "სტრიქონები",
  Comparison: "შედარება",
  "Roll back": "ცვლილებების გაუქმება",
  "Roll back this import where it is safe to do so?":
    "გაუქმდეს ამ იმპორტის ცვლილებები იქ, სადაც ეს უსაფრთხოა?",
  "No imports yet.": "იმპორტები ჯერ არ არის.",
  "Delete this import that is still in review? Its staged rows will be removed; supplier records are not changed.":
    "წაიშალოს განხილვის პროცესში მყოფი ეს იმპორტი? მისი დროებითი სტრიქონები წაიშლება; მომწოდებლის მონაცემები არ შეიცვლება.",
  "Import deleted.": "იმპორტი წაიშალა.",
  "Only imports that are still in review can be deleted": "წაშლა შესაძლებელია მხოლოდ განხილვის პროცესში მყოფი იმპორტის",
  "This import is still uploading; try again later": "იმპორტი ჯერ კიდევ იტვირთება; სცადეთ მოგვიანებით",
  "Import not found": "იმპორტი ვერ მოიძებნა",
  "Download results as CSV": "შედეგების CSV ფაილად ჩამოტვირთვა",
  Worksheet: "ფურცელი",
  Row: "სტრიქონი",
  Name: "დასახელება",
  "Previous purchase price": "წინა შესყიდვის ფასი",
  "New purchase price": "ახალი შესყიდვის ფასი",
  "Previous promo": "წინა აქციის ფასი",
  "New promo": "ახალი აქციის ფასი",
  Errors: "შეცდომები",
  // Products list
  "CET master products. Publishing copies only customer-safe fields to the store.":
    "CET-ის ძირითადი პროდუქტები. გამოქვეყნებისას მაღაზიაში გადადის მხოლოდ მომხმარებლისთვის განკუთვნილი ველები.",
  "Search title, brand or model…": "ძებნა დასახელებით, ბრენდით ან მოდელით…",
  "All statuses": "ყველა სტატუსი",
  "Selling price": "გასაყიდი ფასი",
  Image: "სურათი",
  Category: "კატეგორია",
  "No products yet. Approved imports create draft master products here.":
    "პროდუქტები ჯერ არ არის. დამტკიცებული იმპორტები აქ ძირითად პროდუქტებს მონახაზის სახით ქმნის.",
  "{n} products": "პროდუქტები: {n}",
  // Product editor
  "Save changes": "ცვლილებების შენახვა",
  Unpublish: "გამოქვეყნების გაუქმება",
  "Publish to store": "მაღაზიაში გამოქვეყნება",
  "Saved. Manually edited fields are now locked against supplier imports.":
    "შენახულია. ხელით შეცვლილი ველები ახლა დაცულია მომწოდებლის იმპორტისგან.",
  "Internal title": "შიდა დასახელება",
  "Choose…": "აირჩიეთ…",
  "Technical specifications (from supplier — verify before publishing)":
    "ტექნიკური მახასიათებლები (მომწოდებლისგან — გადაამოწმეთ გამოქვეყნებამდე)",
  "Only approved languages are shown to customers. Georgian must be approved before publishing.":
    "მომხმარებლებს მხოლოდ დამტკიცებული ენები უჩანთ. გამოქვეყნებამდე ქართული თარგმანი უნდა დამტკიცდეს.",
  Title: "სათაური",
  Description: "აღწერა",
  "SEO title": "SEO სათაური",
  "SEO description": "SEO აღწერა",
  Approved: "დამტკიცებულია",
  "Supplier offers (private)": "მომწოდებლების შეთავაზებები (კონფიდენციალური)",
  Purchase: "შესყიდვა",
  Promo: "აქცია",
  "Cost in GEL": "სრული თვითღირებულება ლარში",
  Terms: "პირობები",
  "Potential profit": "შესაძლო მოგება",
  Preferred: "პრიორიტეტული მომწოდებელი",
  " (not in latest file)": " (არ არის ბოლო ფაილში)",
  " · lowest": " · ყველაზე დაბალი",
  "The preferred supplier is chosen manually and is never shown to customers.":
    "პრიორიტეტული მომწოდებელი ხელით აირჩევა და მომხმარებლებს არასდროს უჩანთ.",
  "No image": "სურათი არ არის",
  "Upload a real product photograph. Stored in CET's own storage; save to apply.":
    "ატვირთეთ პროდუქტის რეალური ფოტო. ინახება CET-ის საკუთარ საცავში; ასახვისთვის შეინახეთ.",
  "Retail selling price (₾)": "საცალო ფასი (₾)",
  "Promotional selling price (₾)": "აქციის ფასი (₾)",
  "Corporate selling price (₾)": "კორპორაციული ფასი (₾)",
  "Additional costs (₾)": "დამატებითი ხარჯები (₾)",
  "Purchase cost (GEL)": "შესყიდვის ფასი (₾)",
  "Total acquisition cost": "შეძენის თვითღირებულება",
  "Gross margin": "მთლიანი მოგების მარჟა",
  "Target margin %": "მიზნობრივი მარჟა %",
  "Use {price}": "გამოყენება: {price}",
  "Suggestions never change the selling price until you save.":
    "შემოთავაზება გასაყიდ ფასს არ ცვლის, სანამ არ შეინახავთ.",
  "Field protection": "ველების დაცვა",
  "No manually locked fields.": "ხელით დაბლოკილი ველები არ არის.",
  Unlock: "განბლოკვა",
  "Title is required": "სათაური სავალდებულოა",
  "Selling price must be positive": "გასაყიდი ფასი დადებითი უნდა იყოს",
  "Unpublish this product from the store?": "მოიხსნას ეს პროდუქტი მაღაზიიდან?",
  "Product not found": "პროდუქტი ვერ მოიძებნა",
  // Product images
  Images: "სურათები",
  "Replace image": "სურათის ჩანაცვლება",
  "Main image": "მთავარი სურათი",
  "Make main image": "მთავარ სურათად დაყენება",
  "Move earlier": "წინ გადატანა",
  "Move later": "უკან გადატანა",
  "Delete image": "სურათის წაშლა",
  "Delete this image?": "წაიშალოს ეს სურათი?",
  "Add images": "სურათების დამატება",
  "Optimising and uploading…": "მიმდინარეობს ოპტიმიზაცია და ატვირთვა…",
  "Photos are optimised automatically and get a permanent address. Changes reach the store when you publish again.":
    "ფოტოები ავტომატურად ოპტიმიზდება და მუდმივ მისამართს იღებს. ცვლილებები მაღაზიაში აისახება ხელახალი გამოქვეყნებისას.",
  "A product can have at most {n} images": "პროდუქტს შეიძლება ჰქონდეს მაქსიმუმ {n} სურათი",
  "Only JPEG, PNG or WebP images can be uploaded":
    "შესაძლებელია მხოლოდ JPEG, PNG ან WebP სურათების ატვირთვა",
  "Image not found": "სურათი ვერ მოიძებნა",
  // Pricing rules
  "Pricing rules": "ფასწარმოქმნის წესები",
  "The highest priority matching rule wins; at equal priority the more specific rule wins. Rules only create proposals — prices change after your approval.":
    "მოქმედებს შესაბამისი წესი უმაღლესი პრიორიტეტით; თანაბარი პრიორიტეტისას — უფრო კონკრეტული წესი. წესები მხოლოდ ქმნის შეთავაზებებს — ფასი იცვლება თქვენი დამტკიცების შემდეგ.",
  "Rule name": "წესის დასახელება",
  "Applies to": "ვრცელდება",
  "All products": "ყველა პროდუქტი",
  "Product ID": "პროდუქტის ID",
  Method: "მეთოდი",
  "Fixed profit (₾)": "ფიქსირებული მოგება (₾)",
  "Markup %": "ფასნამატი %",
  Value: "მნიშვნელობა",
  Rounding: "დამრგვალება",
  "No rounding": "დამრგვალების გარეშე",
  "Round up to whole lari": "მთელ ლარამდე ზემოთ",
  "Round up to end in 9": "ზემოთ, 9-ით დაბოლოებამდე",
  Priority: "პრიორიტეტი",
  "Minimum total cost (₾)": "მინიმალური სრული თვითღირებულება (₾)",
  "Maximum total cost (₾)": "მაქსიმალური სრული თვითღირებულება (₾)",
  "Add rule": "წესის დამატება",
  "Example: total cost 100 ₾ → {price}": "მაგალითი: სრული თვითღირებულება 100 ₾ → {price}",
  "Cost range": "თვითღირებულების დიაპაზონი",
  Delete: "წაშლა",
  "Delete this rule?": "წაიშალოს ეს წესი?",
  "No pricing rules yet.": "ფასწარმოქმნის წესები ჯერ არ არის.",
  "Choose what the rule applies to": "აირჩიეთ, რაზე ვრცელდება წესი",
  "Target margin must be below 100%": "მიზნობრივი მარჟა 100%-ზე ნაკლები უნდა იყოს",
  "Price proposals": "ფასის შეთავაზებები",
  "Bulk calculation uses the preferred supplier (or the lowest current offer), exchange rates and additional costs. Products with a manual price override are flagged and never approved in bulk.":
    "მასობრივი გაანგარიშება იყენებს პრიორიტეტულ მომწოდებელს (ან ყველაზე დაბალ მიმდინარე შეთავაზებას), გაცვლით კურსებსა და დამატებით ხარჯებს. ხელით დადგენილი ფასის მქონე პროდუქტები მოინიშნება და მასობრივად არასდროს მტკიცდება.",
  "Calculate proposals": "შეთავაზებების გაანგარიშება",
  "Calculating…": "მიმდინარეობს გაანგარიშება…",
  "{n} price proposals are ready for review.": "განსახილველად მზადაა ფასის {n} შეთავაზება.",
  "Approve page without overrides": "გვერდის დამტკიცება ხელით დადგენილი ფასების გარეშე",
  "Approve {n} proposals on this page? Manual overrides are skipped.":
    "დამტკიცდეს ამ გვერდის {n} შეთავაზება? ხელით დადგენილი ფასები გამოტოვდება.",
  "Reject selected": "მონიშნულის უარყოფა",
  "Current price": "მიმდინარე ფასი",
  "Proposed price": "შემოთავაზებული ფასი",
  Calculated: "გაანგარიშდა",
  "Manual override": "ხელით დადგენილი ფასი",
  "No pending price proposals.": "დამტკიცების მოლოდინში ფასის შეთავაზებები არ არის.",
  "Approved prices apply to master products; published products show them after you publish again.":
    "დამტკიცებული ფასები ძირითად პროდუქტებზე აისახება; გამოქვეყნებულ პროდუქტებზე — ხელახალი გამოქვეყნების შემდეგ.",
  // Translation workspace
  "Georgian, English and Russian side by side. AI translations are saved unapproved; only approved languages reach customers after publishing.":
    "ქართული, ინგლისური და რუსული გვერდიგვერდ. AI თარგმანები ინახება დაუმტკიცებლად; მომხმარებლებს გამოქვეყნების შემდეგ მხოლოდ დამტკიცებული ენები უჩანთ.",
  "{n} translations created; {failed} failed.": "შეიქმნა {n} თარგმანი; ვერ შესრულდა: {failed}.",
  Search: "ძებნა",
  "Missing translation": "თარგმანის გარეშე",
  "Not approved": "დაუმტკიცებელი",
  Language: "ენა",
  "Translating…": "მიმდინარეობს თარგმნა…",
  "AI-translate selected into {language} ({n})": "მონიშნულის AI თარგმანი — {language} ({n})",
  "Approve {language} for selected": "მონიშნულისთვის დამტკიცება — {language}",
  "Withdraw approval": "დამტკიცების გაუქმება",
  "Up to 20 products per AI run. Brand names, models and specifications are kept unchanged; review every AI text before approving.":
    "ერთ AI გაშვებაზე მაქსიმუმ 20 პროდუქტი. ბრენდი, მოდელი და მახასიათებლები უცვლელი რჩება; დამტკიცებამდე გადაამოწმეთ ყოველი AI ტექსტი.",
  "No products match these filters.": "ამ ფილტრებს არცერთი პროდუქტი არ შეესაბამება.",
  // AI enrichment
  "Suggestions are built only from supplier file data and the supplier product links embedded in imports. Every item shows its source and needs your approval.":
    "შეთავაზებები იქმნება მხოლოდ მომწოდებლის ფაილის მონაცემებიდან და იმპორტში ჩაშენებული მომწოდებლის ბმულებიდან. ყოველ ჩანაწერს ახლავს წყარო და სჭირდება თქვენი დამტკიცება.",
  "{n} suggestions from {pages} supplier pages; {unverified} unverifiable facts were discarded.":
    "{n} შეთავაზება მომწოდებლის {pages} გვერდიდან; {unverified} გადაუმოწმებელი ფაქტი უარყოფილია.",
  "No specifications": "მახასიათებლების გარეშე",
  "Analysing…": "მიმდინარეობს ანალიზი…",
  Enrich: "გამდიდრება",
  "Pending suggestions": "დამტკიცების მოლოდინში შეთავაზებები",
  "Needs careful review": "საჭიროებს ყურადღებით გადამოწმებას",
  Sources: "წყაროები",
  "Supplier file": "მომწოდებლის ფაილი",
  "No pending suggestions.": "დამტკიცების მოლოდინში შეთავაზებები არ არის.",
  "Approved specifications are added to the product and locked against imports. Approved descriptions are saved as unapproved translations for final review. Approved images are copied into CET storage.":
    "დამტკიცებული მახასიათებლები ემატება პროდუქტს და დაცულია იმპორტისგან. დამტკიცებული აღწერები ინახება დაუმტკიცებელ თარგმანად საბოლოო გადამოწმებისთვის. დამტკიცებული სურათები კოპირდება CET-ის საცავში.",
  "No supplier data or readable supplier links for this product":
    "ამ პროდუქტისთვის მომწოდებლის მონაცემები ან წაკითხვადი ბმულები არ არის",
  "Suggestion not found": "შეთავაზება ვერ მოიძებნა",
  "The image could not be downloaded from the supplier page":
    "სურათის ჩამოტვირთვა მომწოდებლის გვერდიდან ვერ მოხერხდა",
  "The image is larger than 10 MB": "სურათი 10 მბ-ზე დიდია",
  "AI credits are exhausted. Add credits and try again.":
    "AI კრედიტი ამოიწურა. შეავსეთ და სცადეთ თავიდან.",
  "The AI service is busy. Try again in a minute.": "AI სერვისი გადატვირთულია. სცადეთ ერთ წუთში.",
  "The AI service could not complete the request.": "AI სერვისმა მოთხოვნა ვერ შეასრულა.",
  // Production import diagnostics and pricing
  "Preparing report…": "მოხსენება მზადდება…",
  "Download issue report": "პრობლემების მოხსენების ჩამოტვირთვა",
  "Correction saved and revalidated. Original supplier cells are unchanged.":
    "კორექტირება შენახული და ხელახლა გადამოწმებულია. მომწოდებლის საწყისი უჯრები უცვლელია.",
  "Issue report downloaded with {n} rows.": "ჩამოიტვირთა პრობლემების მოხსენება — {n} სტრიქონი.",
  "Invalid, duplicate and uncertain rows": "არასწორი, დუბლიკატი და გაურკვეველი სტრიქონები",
  "Use the issue report to see worksheet, original row, model, validation error and suggested correction. Correct a row to revalidate it without uploading the workbook again. Every correction is audited and source cells are never overwritten.":
    "მოხსენებაში ნახავთ ფურცელს, საწყის სტრიქონს, მოდელს, ვალიდაციის შეცდომასა და შემოთავაზებულ კორექტირებას. სტრიქონის შესწორების შემდეგ მისი გადამოწმება მთლიანი ფაილის ხელახლა ატვირთვის გარეშეა შესაძლებელი. ყველა კორექტირება ფიქსირდება აუდიტში და საწყისი უჯრები არასდროს იცვლება.",
  "Correct and revalidate": "კორექტირება და ხელახლა გადამოწმება",
  "{n} previous corrections recorded": "წინა კორექტირებები აუდიტში: {n}",
  "Only the proposed CET record is edited. Original worksheet cells, embedded links and incoming supplier values remain unchanged. Saving runs comparison again immediately.":
    "რედაქტირდება მხოლოდ შემოთავაზებული CET-ის ჩანაწერი. ფურცლის საწყისი უჯრები, ჩაშენებული ბმულები და მომწოდებლის მიღებული მნიშვნელობები უცვლელი რჩება. შენახვისთანავე შედარება ხელახლა სრულდება.",
  "Validating…": "მიმდინარეობს გადამოწმება…",
  "Save correction and revalidate": "კორექტირების შენახვა და ხელახლა გადამოწმება",
  "Validation error": "ვალიდაციის შეცდომა",
  "Suggested correction": "შემოთავაზებული კორექტირება",
  "Enter the supplier-confirmed regular purchase price. Keep the promotional price only when it is lower.":
    "შეიყვანეთ მომწოდებლის მიერ დადასტურებული ჩვეულებრივი შესყიდვის ფასი. შეინახეთ აქციის ფასი მხოლოდ მაშინ, როცა ის ჩვეულებრივ ფასზე დაბალია.",
  "If the supplier confirms that the promotional amount is the only purchase price, move it to Purchase price and clear Promotional purchase price.":
    "თუ მომწოდებელი დაადასტურებს, რომ აქციის თანხა ერთადერთი შესყიდვის ფასია, გადაიტანეთ ის ველში „შესყიდვის ფასი“ და გაასუფთავეთ „შესყიდვის აქციის ფასი“.",
  "Enter the brand exactly as confirmed by the supplier.":
    "შეიყვანეთ ბრენდი ზუსტად ისე, როგორც მომწოდებელმა დაადასტურა.",
  "Enter the exact manufacturer model, including variant suffixes.":
    "შეიყვანეთ მწარმოებლის ზუსტი მოდელი, ვარიანტის დანამატებებით.",
  "This brand and model occur more than once. Confirm the authoritative offer, consolidate it into one row and exclude the other.":
    "ეს ბრენდი და მოდელი ერთზე მეტჯერ გვხვდება. დაადასტურეთ რომელი შეთავაზებაა უპირატესი, გააერთიანეთ ერთ სტრიქონში და მეორე გამორიცხეთ.",
  "Compare identifiers and the earlier matching product. Correct the identifier or model, or exclude this row.":
    "შეადარეთ იდენტიფიკატორები და ადრინდელი დამთხვევის პროდუქტი. შეასწორეთ იდენტიფიკატორი ან მოდელი, ან გამორიცხეთ ეს სტრიქონი.",
  "The cost range is invalid": "თვითღირებულების დიაპაზონი არასწორია",
  "Pricing rule not found": "ფასწარმოქმნის წესი ვერ მოიძებნა",
  "Edit pricing rule": "ფასწარმოქმნის წესის რედაქტირება",
  "Highest priority wins, then product, supplier, nearest category, brand and all products. A narrower cost range and then the older rule break remaining ties. Rules create proposals only; prices change after approval.":
    "უპირატესია უმაღლესი პრიორიტეტი, შემდეგ — პროდუქტი, მომწოდებელი, უახლოესი კატეგორია, ბრენდი და ყველა პროდუქტი. დარჩენილი თანასწორობისას გამოიყენება უფრო ვიწრო თვითღირებულების დიაპაზონი, შემდეგ — უფრო ძველი წესი. წესები ქმნის მხოლოდ შეთავაზებებს; ფასი დამტკიცების შემდეგ იცვლება.",
  "Cancel edit": "რედაქტირების გაუქმება",
  "Apply to this category and all descendant subcategories":
    "ამ კატეგორიასა და მის ყველა დაქვემდებარებულ ქვეკატეგორიაზე",
  "Saving…": "მიმდინარეობს შენახვა…",
  "Save rule changes": "წესის ცვლილებების შენახვა",
  "Includes subcategories": "ქვეკატეგორიების ჩათვლით",
  "Bulk profitability preview": "მომგებიანობის მასობრივი წინასწარი ნახვა",
  "Bulk calculation uses the preferred supplier (or the lowest current offer), exchange rates and additional costs. Products with a manual price override are flagged and always preserved during automated approval.":
    "მასობრივი გაანგარიშება იყენებს პრიორიტეტულ მომწოდებელს (ან ყველაზე დაბალ მიმდინარე შეთავაზებას), გაცვლით კურსებსა და დამატებით ხარჯებს. ხელით დადგენილი ფასის მქონე პროდუქტები მონიშნულია და ავტომატური დამტკიცებისას ყოველთვის უცვლელი რჩება.",
  Proposals: "შეთავაზებები",
  "Current gross profit": "მიმდინარე მთლიანი მოგება",
  "Projected gross profit": "პროგნოზირებული მთლიანი მოგება",
  "Projected gross margin": "პროგნოზირებული მთლიანი მოგების მარჟა",
  "Price increases": "ფასის ზრდა",
  "Price decreases": "ფასის შემცირება",
  "Manual prices preserved": "ხელით დადგენილი ფასები შენარჩუნებულია",
  "{n} proposals processed; {manual} manual prices preserved.":
    "დამუშავდა {n} შეთავაზება; ხელით დადგენილი ფასები შენარჩუნდა: {manual}.",
  "Approve selected without overrides ({n})":
    "მონიშნულის დამტკიცება ხელით დადგენილი ფასების გარეშე ({n})",
  "This product was changed by another administrator. Reload it before saving.":
    "ეს პროდუქტი სხვა ადმინისტრატორმა შეცვალა. შენახვამდე განაახლეთ გვერდი.",
  "This pricing rule was changed by another administrator. Reload it before saving.":
    "ეს ფასწარმოქმნის წესი სხვა ადმინისტრატორმა შეცვალა. შენახვამდე განაახლეთ გვერდი.",
  "This import row was changed by another administrator. Reload it before saving.":
    "იმპორტის ეს სტრიქონი სხვა ადმინისტრატორმა შეცვალა. შენახვამდე განაახლეთ გვერდი.",
  "Product, supplier cost, exchange rate or pricing rule changed after calculation. Calculate proposals again.":
    "გაანგარიშების შემდეგ პროდუქტი, მომწოდებლის ღირებულება, გაცვლითი კურსი ან ფასწარმოქმნის წესი შეიცვალა. ხელახლა გაანგარიშეთ შეთავაზებები.",
  "Another administrator is staging this import. Try again shortly.":
    "სხვა ადმინისტრატორი ამ იმპორტს ამზადებს. სცადეთ მოგვიანებით.",
  "The staging session expired or belongs to another administrator. Resume the same file.":
    "მომზადების სესია ვადაგასულია ან სხვა ადმინისტრატორს ეკუთვნის. განაგრძეთ იგივე ფაილი.",
  "Import is not open for staging": "იმპორტი მომზადების ეტაპზე აღარ არის",
  "The selected workbook has no rows to import": "არჩეულ ფაილში შესატანი სტრიქონები არ არის",
  "Prices and costs cannot be negative": "ფასები და ხარჯები უარყოფითი ვერ იქნება",
  "Translations are invalid": "თარგმანების მონაცემები არასწორია",
  "Unknown translation language": "თარგმანის ენა უცნობია",
  "Category not found": "კატეგორია ვერ მოიძებნა",
  "Image suggestions require validated storage upload":
    "სურათის შეთავაზება საჭიროებს გადამოწმებულ ატვირთვას CET-ის საცავში",
  "Validated image data is required": "საჭიროა სურათის გადამოწმებული მონაცემები",
  "The supplier response is too large": "მომწოდებლის პასუხი დასაშვებ ზომაზე დიდია",
  "The supplier URL is not a safe public HTTPS address":
    "მომწოდებლის URL არ წარმოადგენს უსაფრთხო საჯარო HTTPS მისამართს",
  "The supplier URL does not resolve to a public network address":
    "მომწოდებლის URL საჯარო ქსელის მისამართზე არ გადამისამართდება",
  "Supplier redirects are not followed": "მომწოდებლის გადამისამართებები არ შესრულდება",
  "The supplier source could not be downloaded": "მომწოდებლის წყაროს ჩამოტვირთვა ვერ მოხერხდა",
  "The AI provider declined this request. Review the source data.":
    "AI სერვისმა მოთხოვნა უარყო. გადაამოწმეთ საწყისი მონაცემები.",
  // Durable AI work and supplier image acquisition
  "Durable bulk AI jobs": "გაგრძელებადი მასობრივი AI სამუშაოები",
  "Only the products you selected are included. Estimate usage first, then explicitly approve the job. Each scheduled run processes at most one product; completed items are never repeated.":
    "ჩართულია მხოლოდ თქვენი მონიშნული პროდუქტები. ჯერ შეაფასეთ რესურსი, შემდეგ მკაფიოდ დაამტკიცეთ სამუშაო. ყოველი დაგეგმილი გაშვება ამუშავებს მაქსიმუმ ერთ პროდუქტს; დასრულებული ერთეულები არასდროს მეორდება.",
  "Estimating…": "შეფასება მიმდინარეობს…",
  "Estimate AI usage for {n} selected": "AI რესურსის შეფასება მონიშნულისთვის: {n}",
  "Estimated: {input} input tokens · {output} output tokens · {credits} credits":
    "შეფასება: {input} შემავალი ტოკენი · {output} გამომავალი ტოკენი · {credits} კრედიტი",
  "Approve this AI job and its estimated usage? Only selected products will be processed.":
    "დაამტკიცებთ AI სამუშაოსა და რესურსის შეფასებას? დამუშავდება მხოლოდ მონიშნული პროდუქტები.",
  "Approve and start AI job": "AI სამუშაოს დამტკიცება და დაწყება",
  "Starting…": "იწყება…",
  "AI job {id} approved for {n} products. Progress is saved after every item.":
    "AI სამუშაო {id} დამტკიცდა {n} პროდუქტისთვის. პროგრესი ყოველი ერთეულის შემდეგ ინახება.",
  Pause: "შეჩერება",
  Resume: "გაგრძელება",
  "Retry unfinished": "დაუსრულებლის გამეორება",
  "Cancel remaining AI work? Completed items stay saved.":
    "გაუქმდეს დარჩენილი AI სამუშაო? დასრულებული ერთეულები შენახული დარჩება.",
  "Cancel job": "სამუშაოს გაუქმება",
  "{done} completed · {failed} failed · {total} total":
    "დასრულდა: {done} · ვერ შესრულდა: {failed} · სულ: {total}",
  "Usage: {input} + {output} tokens · {credits} credits (actual)":
    "რესურსი: {input} + {output} ტოკენი · {credits} კრედიტი (ფაქტიური)",
  "Select product for bulk AI": "პროდუქტის მონიშვნა მასობრივი AI-სთვის",
  "Choose between 1 and 50 products": "აირჩიეთ 1-დან 50-მდე პროდუქტი",
  "Choose at least one translation language": "აირჩიეთ თარგმანის მინიმუმ ერთი ენა",
  "The selected products are invalid or duplicated": "მონიშნული პროდუქტები არასწორია ან მეორდება",
  "AI job not found": "AI სამუშაო ვერ მოიძებნა",
  "Unknown AI job action": "AI სამუშაოს მოქმედება უცნობია",
  "AI job lease is no longer valid": "AI სამუშაოს ექსკლუზიური სესია აღარ არის მოქმედი",
  "Processing was interrupted. Review the item and retry explicitly.":
    "დამუშავება შეწყდა. გადაამოწმეთ ერთეული და მკაფიოდ გაუშვით ხელახლა.",
  "Paused by administrator": "ადმინისტრატორის მიერ შეჩერებული",
  "Only valid JPEG, PNG or WebP images can be acquired":
    "მისაღებია მხოლოდ გადამოწმებული JPEG, PNG ან WebP სურათები",
  "Image acquisition failed": "სურათის მიღება ვერ მოხერხდა",
  "Product data is invalid": "პროდუქტის მონაცემები არასწორია",
  "Import row not found": "იმპორტის სტრიქონი ვერ მოიძებნა",
  "Unknown import decision": "იმპორტის გადაწყვეტილება უცნობია",
  "A staging batch must contain 1 to 500 rows":
    "მომზადების პაკეტი უნდა შეიცავდეს 1-დან 500-მდე სტრიქონს",
  "Unknown suggestion type": "შეთავაზების ტიპი უცნობია",
  "A product can have at most 20 images": "პროდუქტს შეიძლება ჰქონდეს მაქსიმუმ 20 სურათი",
  // Commerce, orders, customers, VAT and delivery
  "Manage submitted orders, payments, delivery adjustments and customer timelines.":
    "მართეთ გაგზავნილი შეკვეთები, გადახდები, მიწოდების კორექტირება და მომხმარებლის ქრონოლოგია.",
  "Export orders": "შეკვეთების ექსპორტი",
  "Order number": "შეკვეთის ნომერი",
  Customer: "მომხმარებელი",
  Type: "ტიპი",
  "Net total": "თანხა დღგ-ის გარეშე",
  VAT: "დღგ",
  Total: "ჯამი",
  Paid: "გადახდილი",
  Order: "შეკვეთა",
  "Customer type": "მომხმარებლის ტიპი",
  Individual: "ფიზიკური პირი",
  Company: "კომპანია",
  All: "ყველა",
  From: "დაწყება",
  To: "დასრულება",
  "Payment status": "გადახდის სტატუსი",
  "Order, customer, email or company": "შეკვეთა, მომხმარებელი, ელფოსტა ან კომპანია",
  items: "პროდუქტი",
  "No orders match these filters.": "ამ ფილტრებს არცერთი შეკვეთა შეესაბამება.",
  "Back to orders": "შეკვეთებზე დაბრუნება",
  "Order items": "შეკვეთის პროდუქტები",
  Quantity: "რაოდენობა",
  "Net price": "ფასი დღგ-ის გარეშე",
  "Expected gross profit": "მოსალოდნელი მთლიანი მოგება",
  "Order activity": "შეკვეთის ისტორია",
  "Internal comments": "შიდა კომენტარები",
  "Order management": "შეკვეთის მართვა",
  "Delivery fee override": "მიწოდების ღირებულების ხელით კორექტირება",
  "Delivery fee to be confirmed": "მიწოდების ღირებულება დასადასტურებელია",
  "VAT-exempt transaction": "დღგ-ისგან გათავისუფლებული ოპერაცია",
  "Internal comment": "შიდა კომენტარი",
  "Save order": "შეკვეთის შენახვა",
  "Order totals": "შეკვეთის ჯამები",
  "Paid total": "გადახდილი თანხა",
  "Record payment": "გადახდის დაფიქსირება",
  Amount: "თანხა",
  "Payment method": "გადახდის მეთოდი",
  Reference: "სარეფერენსო ნომერი",
  "Customer and delivery": "მომხმარებელი და მიწოდება",
  "Self-pickup": "თვითგატანა",
  "Approve corporate pricing and manage company details and commercial conditions.":
    "დაამტკიცეთ კორპორაციული ფასები და მართეთ კომპანიის დეტალები და კომერციული პირობები.",
  "Manage individual customers, account status, contacts and order history.":
    "მართეთ ფიზიკური პირების ანგარიშები, სტატუსი, კონტაქტები და შეკვეთების ისტორია.",
  "Account status": "ანგარიშის სტატუსი",
  Suspended: "შეჩერებული",
  "Pending corporate approval": "კორპორაციული დამტკიცების მოლოდინში",
  "Corporate approved": "კორპორაციული ანგარიში დამტკიცებულია",
  Registered: "რეგისტრაცია",
  "Total order value": "შეკვეთების ჯამური ღირებულება",
  "Outstanding orders": "მიმდინარე დადასტურებული შეკვეთები",
  "Name, email, phone or identification number":
    "სახელი, ელფოსტა, ტელეფონი ან საიდენტიფიკაციო ნომერი",
  "No customers match these filters.": "ამ ფილტრებს არცერთი მომხმარებელი შეესაბამება.",
  "Edit customer": "მომხმარებლის რედაქტირება",
  "First name": "სახელი",
  "Last name": "გვარი",
  "Save customer": "მომხმარებლის შენახვა",
  "Approve corporate pricing": "კორპორაციული ფასების დამტკიცება",
  "Commercial conditions": "კომერციული პირობები",
  "VAT and delivery": "დღგ და მიწოდება",
  "Configure VAT-inclusive pricing and delivery rules throughout Georgia. Unmatched delivery is never assumed free.":
    "განასაზღვრეთ დღგ-ით ფასები და მიწოდების წესები საქართველოს მასშტაბით. შეუსაბამო მიწოდება არასდროს ითვლება უფასოდ.",
  "Add delivery rule": "მიწოდების წესის დამატება",
  "The highest priority rule whose customer, location, order value and every product condition match applies. Free-delivery thresholds use the product total including VAT.":
    "მოქმედებს უმაღლესი პრიორიტეტის წესი, რომელსაც შეესაბამება მომხმარებელი, მდებარეობა, შეკვეთის ღირებულება და ყველა პროდუქტის პირობა. უფასო მიწოდების ზღვარი ითვლის პროდუქტების ჯამს დღგ-ით.",
  "All customers": "ყველა მომხმარებელი",
  "All cities": "ყველა ქალაქი",
  "All regions": "ყველა რეგიონი",
  Fee: "ღირებულება",
  "No free-delivery threshold": "უფასო მიწოდების ზღვარი არ არის",
  "Free above {amount} ₾": "უფასო {amount} ₾-ზე მეტი შეკვეთისას",
  "No delivery rules configured. Delivery fees remain to be confirmed.":
    "მიწოდების წესები არ არის კონფიგურირებული. მიწოდების ღირებულება დასადასტურებელია.",
  "VAT settings": "დღგ-ის პარამეტრები",
  "VAT rate (%)": "დღგ-ის განაკვეთი (%)",
  "Administrator new-order email": "ადმინისტრატორის ელფოსტა ახალი შეკვეთებისთვის",
  "Selling prices include VAT": "გასაყიდი ფასები შეიცავს დღგ-ს",
  "Configured delivery fees include VAT": "კონფიგურირებული მიწოდების ღირებულება შეიცავს დღგ-ს",
  "Profit, markup and margin use amounts excluding recoverable VAT. Existing orders preserve their original VAT snapshot.":
    "მოგება, ფასნამატი და მარჟა ითვლება აღსადგენი დღგ-ის გარეშე. არსებული შეკვეთები ინარჩუნებს თავდაპირველ დღგ-ის მონაცემებს.",
  "Save VAT settings": "დღგ-ის პარამეტრების შენახვა",
  "Edit delivery rule": "მიწოდების წესის რედაქტირება",
  "City (blank for all)": "ქალაქი (ცარიელი — ყველა)",
  "Region (blank for all)": "რეგიონი (ცარიელი — ყველა)",
  "Category (blank for all)": "კატეგორია (ცარიელი — ყველა)",
  "All categories": "ყველა კატეგორია",
  "Minimum weight (kg)": "მინიმალური წონა (კგ)",
  "Maximum weight (kg)": "მაქსიმალური წონა (კგ)",
  "Maximum length (cm)": "მაქსიმალური სიგრძე (სმ)",
  "Maximum width (cm)": "მაქსიმალური სიგანე (სმ)",
  "Maximum height (cm)": "მაქსიმალური სიმაღლე (სმ)",
  "Minimum order value": "შეკვეთის მინიმალური ღირებულება",
  "Maximum order value": "შეკვეთის მაქსიმალური ღირებულება",
  "Free delivery above": "უფასო მიწოდება ზემოთ",
  "Delivery fee": "მიწოდების ღირებულება",
  "If a weight or dimension condition is set, products missing that measurement do not match this rule.":
    "წონის ან განზომილების პირობისას, შესაბამისი მონაცემის გარეშე პროდუქტი ამ წესს არ შეესაბამება.",
  "Save delivery rule": "მიწოდების წესის შენახვა",
  "Sales dashboard": "გაყიდვების დაფა",
  "Submitted orders, confirmed sales, received payments and recognized revenue are separate measures.":
    "გაგზავნილი შეკვეთები, დადასტურებული გაყიდვები, მიღებული გადახდები და აღიარებული შემოსავალი ცალ-ცალკე მაჩვენებლებია.",
  "Total orders": "სულ შეკვეთები",
  "New orders": "ახალი შეკვეთები",
  "Confirmed orders": "დადასტურებული შეკვეთები",
  "Completed orders": "დასრულებული შეკვეთები",
  "Cancelled orders": "გაუქმებული შეკვეთები",
  "Retail orders": "საცალო შეკვეთები",
  "Corporate orders": "კორპორაციული შეკვეთები",
  "Submitted order value": "გაგზავნილი შეკვეთების ღირებულება",
  "Confirmed sales value": "დადასტურებული გაყიდვების ღირებულება",
  "Received payments": "მიღებული გადახდები",
  "Recognized revenue (net)": "აღიარებული შემოსავალი (დღგ-ის გარეშე)",
  "Average order value": "შეკვეთის საშუალო ღირებულება",
  "Expected gross margin": "მოსალოდნელი მთლიანი მოგების მარჟა",
  "Best-selling products": "ყველაზე გაყიდვადი პროდუქტები",
  "No sales in this period.": "ამ პერიოდში გაყიდვები არ არის.",
  "Weight (kg)": "წონა (კგ)",
  "Length (cm)": "სიგრძე (სმ)",
  "Width (cm)": "სიგანე (სმ)",
  "Height (cm)": "სიმაღლე (სმ)",
  "Delivery measurements": "მიწოდების განზომილებები",
  Address: "მისამართი",
  "Delivery rules": "მიწოდების წესები",
  // Server messages (raised by database functions)
  "Product prices changed after calculation. Calculate proposals again.":
    "გაანგარიშების შემდეგ პროდუქტის ფასები შეიცვალა. ხელახლა გაანგარიშეთ შეთავაზებები.",
  "Resuming an interrupted import": "შეწყვეტილი იმპორტის გაგრძელება",
  "The upload was interrupted. Upload the same file again to resume.":
    "ატვირთვა შეწყდა. გასაგრძელებლად ხელახლა ატვირთეთ იგივე ფაილი.",
  "Import is incomplete: not every row was received. Upload the same file again to resume.":
    "იმპორტი არასრულია: ყველა სტრიქონი არ მიღებულა. გასაგრძელებლად ხელახლა ატვირთეთ იგივე ფაილი.",
  "Authentication required": "საჭიროა ავტორიზაცია",
  "Invalid cart": "კალათის მონაცემები არასწორია",
  "Invalid cart item": "კალათის პროდუქტი არასწორია",
  "Product unavailable": "პროდუქტი ხელმისაწვდომი არ არის",
  "Invalid delivery method": "მიწოდების მეთოდი არასწორია",
  "Invalid language": "ენა არასწორია",
  "Account is not active": "ანგარიში აქტიური არ არის",
  PRICE_CHANGED: "ფასი შეიცვალა",
  PRODUCT_UNAVAILABLE: "პროდუქტი მარაგში აღარ არის",
  DELIVERY_CHANGED: "მიწოდების ღირებულება შეიცვალა",
  "Cart changed": "კალათა შეიცვალა",
  "Terms must be accepted": "აუცილებელია წესებსა და პირობებზე თანხმობა",
  "Contact details are invalid": "საკონტაქტო მონაცემები არასწორია",
  "Delivery address is required": "მიწოდების მისამართი სავალდებულოა",
  "Company details are required": "კომპანიის დეტალები სავალდებულოა",
  "Order not found": "შეკვეთა ვერ მოიძებნა",
  "Commerce settings are invalid": "კომერციის პარამეტრები არასწორია",
  "Delivery rule is invalid": "მიწოდების წესი არასწორია",
  "Delivery rule not found": "მიწოდების წესი ვერ მოიძებნა",
  "This delivery rule was changed by another administrator. Reload it before saving.":
    "მიწოდების ეს წესი სხვა ადმინისტრატორმა შეცვალა. შენახვამდე განაახლეთ გვერდი.",
  "Customer not found": "მომხმარებელი ვერ მოიძებნა",
  "This customer was changed by another administrator. Reload it before saving.":
    "ეს მომხმარებელი სხვა ადმინისტრატორმა შეცვალა. შენახვამდე განაახლეთ გვერდი.",
  "Invalid account status": "ანგარიშის სტატუსი არასწორია",
  "Invalid order status": "შეკვეთის სტატუსი არასწორია",
  "Delivery and tax can only be adjusted before confirmation":
    "მიწოდებისა და გადასახადის კორექტირება შესაძლებელია მხოლოდ დადასტურებამდე",
  "Delivery fee cannot be negative": "მიწოდების ღირებულება უარყოფითი ვერ იქნება",
  "Payment amount must be positive": "გადახდის თანხა დადებითი უნდა იყოს",
  "Administrator permission required": "საჭიროა ადმინისტრატორის უფლება",
  "Import is not open for review": "იმპორტი განხილვისთვის ღია არ არის",
  "Import has already been committed or is not ready":
    "იმპორტი უკვე საბოლოოდ დადასტურებულია ან ჯერ მზად არ არის",
  "Supplier records changed after this preview was prepared. Re-run the comparison.":
    "მომწოდებლის ჩანაწერები შეიცვალა ამ წინასწარი ნახვის მომზადების შემდეგ. გაუშვით შედარება თავიდან.",
  "Only committed imports can be rolled back":
    "ცვლილებების გაუქმება შესაძლებელია მხოლოდ საბოლოოდ დადასტურებული იმპორტისთვის",
  "Set an approved retail selling price before publishing":
    "გამოქვეყნებამდე მიუთითეთ დამტკიცებული საცალო ფასი",
  "Choose a category before publishing": "გამოქვეყნებამდე აირჩიეთ კატეგორია",
  "Add a product image before publishing": "გამოქვეყნებამდე დაამატეთ პროდუქტის სურათი",
  "Approve the Georgian title and description before publishing":
    "გამოქვეყნებამდე დაამტკიცეთ ქართული სათაური და აღწერა",
  "Promotional price must be lower than the retail price":
    "აქციის ფასი საცალო ფასზე დაბალი უნდა იყოს",
} as const;

export type AdminKey = keyof typeof ka;
type Vars = Readonly<Record<string, string | number>>;

const kaLookup = new Map<string, string>(Object.entries(ka));

function fill(template: string, vars: Vars | undefined): string {
  if (vars === undefined) {
    return template;
  }
  return template.replaceAll(/\{(\w+)\}/gu, (whole: string, name: string) => {
    const value = vars[name];
    return value === undefined ? whole : String(value);
  });
}

export function translateAdmin(locale: AdminLocale, key: AdminKey, vars?: Vars): string {
  return fill(locale === "en" ? key : ka[key], vars);
}

// Translates text that arrives at runtime (database messages, stored import warnings); unknown text is shown as is.
export function translateDynamic(locale: AdminLocale, text: string): string {
  if (locale === "en") {
    return text;
  }
  return kaLookup.get(text) ?? text;
}

const statusLabels: Readonly<Record<AdminLocale, Readonly<Record<string, string>>>> = {
  en: {
    queued: "Queued",
    running: "Running",
    paused: "Paused",
    completed: "Completed",
    completed_with_errors: "Completed with errors",
    failed: "Failed",
    cancelled: "Cancelled",
    processing: "Processing",
    draft: "Draft",
    published: "Published",
    archived: "Archived",
    staging: "Preparing",
    review: "In review",
    committed: "Committed",
    rolled_back: "Rolled back",
    pending: "Pending approval",
    approved: "Approved",
    rejected: "Rejected",
    excluded: "Excluded",
    new: "New",
    changed: "Changed",
    unchanged: "Unchanged",
    duplicate: "Duplicate",
    uncertain: "Uncertain",
    invalid: "Invalid",
    missing: "Missing",
    manual: "Manual",
    supplier: "Supplier",
    import_committed: "Import committed",
    import_rolled_back: "Import rolled back",
    product_published: "Product published",
    product_unpublished: "Product unpublished",
    product: "Product",
    supplier_import_job: "Supplier import",
    title: "Title",
    specs: "Specifications",
    category: "Category",
    retail_price: "Retail price",
    promo_price: "Promotional price",
    image: "Image",
    translations: "Translations",
    created: "Created",
    updated: "Updated",
    marked_missing: "Marked missing",
    products_created: "Products created",
    restored: "Restored",
    skipped: "Skipped",
    under_review: "Under review",
    confirmed: "Confirmed",
    awaiting_payment: "Awaiting payment",
    paid: "Paid",
    preparing: "Preparing",
    ready_for_pickup: "Ready for pickup",
    shipped: "Shipped",
    delivered: "Delivered",
    unpaid: "Unpaid",
    partially_paid: "Partially paid",
    refunded: "Refunded",
    order_submitted: "Order submitted",
    order_updated: "Order updated",
    payment_recorded: "Payment recorded",
    all: "All",
    total: "Total",
  },
  ka: {
    queued: "რიგში",
    running: "სრულდება",
    paused: "შეჩერებული",
    completed: "დასრულებული",
    completed_with_errors: "დასრულდა შეცდომებით",
    failed: "ვერ შესრულდა",
    cancelled: "გაუქმებული",
    processing: "მუშავდება",
    draft: "მონახაზი",
    published: "გამოქვეყნებული",
    archived: "დაარქივებული",
    staging: "მზადდება",
    review: "განხილვაშია",
    committed: "საბოლოოდ დადასტურებული",
    rolled_back: "ცვლილებები გაუქმებულია",
    pending: "დამტკიცების მოლოდინში",
    approved: "დამტკიცებული",
    rejected: "უარყოფილი",
    excluded: "გამორიცხული",
    new: "ახალი",
    changed: "შეცვლილი",
    unchanged: "უცვლელი",
    duplicate: "დუბლიკატი",
    uncertain: "გაურკვეველი",
    invalid: "არასწორი",
    missing: "აკლია",
    manual: "ხელით",
    supplier: "მომწოდებელი",
    import_committed: "იმპორტი საბოლოოდ დადასტურდა",
    import_rolled_back: "იმპორტის ცვლილებები გაუქმდა",
    product_published: "პროდუქტი გამოქვეყნდა",
    product_unpublished: "პროდუქტი მოიხსნა",
    product: "პროდუქტი",
    supplier_import_job: "მომწოდებლის იმპორტი",
    title: "სათაური",
    specs: "მახასიათებლები",
    category: "კატეგორია",
    retail_price: "საცალო ფასი",
    promo_price: "აქციის ფასი",
    image: "სურათი",
    translations: "თარგმანები",
    created: "შექმნილი",
    updated: "განახლებული",
    marked_missing: "მონიშნულია როგორც აღარ მოწოდებადი",
    products_created: "შექმნილი პროდუქტები",
    restored: "აღდგენილი",
    skipped: "გამოტოვებული",
    under_review: "განხილვაშია",
    confirmed: "დადასტურებული",
    awaiting_payment: "გადახდის მოლოდინში",
    paid: "გადახდილი",
    preparing: "მზადდება",
    ready_for_pickup: "თვითგატანისთვის მზადაა",
    shipped: "გაგზავნილი",
    delivered: "მიწოდებული",
    unpaid: "გადაუხდელი",
    partially_paid: "ნაწილობრივ გადახდილი",
    refunded: "დაბრუნებული",
    order_submitted: "შეკვეთა გაგზავნილია",
    order_updated: "შეკვეთა განახლდა",
    payment_recorded: "გადახდა დაფიქსირდა",
    all: "ყველა",
    total: "სულ",
  },
};

// Labels for status codes and other stored identifiers; unknown codes are humanised.
export function statusLabel(locale: AdminLocale, code: string): string {
  return statusLabels[locale][code] ?? code.replaceAll("_", " ");
}

const intlTag: Readonly<Record<AdminLocale, string>> = { ka: "ka-GE", en: "en-GB" };

export function formatAdminNumber(
  locale: AdminLocale,
  value: number,
  maximumFractionDigits = 2,
): string {
  return new Intl.NumberFormat(intlTag[locale], { maximumFractionDigits }).format(value);
}
export function formatAdminMoney(locale: AdminLocale, value: number): string {
  return `${new Intl.NumberFormat(intlTag[locale], { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} ₾`;
}
export function formatAdminDate(locale: AdminLocale, iso: string): string {
  return new Intl.DateTimeFormat(intlTag[locale], {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
}
export function formatAdminDateTime(locale: AdminLocale, iso: string): string {
  return new Intl.DateTimeFormat(intlTag[locale], {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}
const summarySchema = z.record(z.string(), z.json());

// Summary objects such as {"new": 3, "changed": 1} rendered with translated labels.
export function formatSummary(locale: AdminLocale, summary: Json): string {
  const parsed = summarySchema.safeParse(summary);
  if (!parsed.success) {
    return "";
  }
  return Object.entries(parsed.data)
    .map(([key, value]) => {
      const amount = z.number().safeParse(value);
      return `${statusLabel(locale, key)}: ${amount.success ? formatAdminNumber(locale, amount.data) : JSON.stringify(value)}`;
    })
    .join(" · ");
}
