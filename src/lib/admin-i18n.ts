import { z } from 'zod';
import type { Json } from '@/integrations/supabase/types';

// Administration interface dictionary. Keys are the English text; every key must have a Georgian value.
// New admin modules add their strings here so both languages exist from the start.
export const adminLocaleSchema = z.enum(['ka', 'en']);
export type AdminLocale = z.infer<typeof adminLocaleSchema>;
export const defaultAdminLocale: AdminLocale = 'ka';

const ka = {
  // Shell and navigation
  'Dashboard': 'მთავარი დაფა',
  'Products': 'პროდუქტები',
  'Categories': 'კატეგორიები',
  'Brands': 'ბრენდები',
  'Suppliers': 'მომწოდებლები',
  'Product imports': 'პროდუქტების იმპორტი',
  'Import history': 'იმპორტის ისტორია',
  'Pricing': 'ფასწარმოქმნა',
  'Customers': 'მომხმარებლები',
  'Companies': 'კომპანიები',
  'Orders': 'შეკვეთები',
  'Website': 'ვებგვერდი',
  'Translations': 'თარგმანები',
  'Activity logs': 'აქტივობის ჟურნალი',
  'Settings': 'პარამეტრები',
  'Soon': 'მალე',
  'Operations console': 'მართვის პანელი',
  '← View storefront': '← მაღაზიის ნახვა',
  'Admin panel language': 'პანელის ენა',
  'Administrator access required': 'საჭიროა ადმინისტრატორის უფლება',
  'This account does not have permission to open the CET operations console.': 'ამ ანგარიშს არ აქვს CET-ის მართვის პანელზე წვდომის უფლება.',
  'Return to the store': 'მაღაზიაში დაბრუნება',
  'Main navigation': 'მთავარი ნავიგაცია',
  // Common
  'Previous': 'წინა',
  'Next': 'შემდეგი',
  'Loading…': 'იტვირთება…',
  'Saved.': 'შენახულია.',
  'Cancel': 'გაუქმება',
  'Edit': 'რედაქტირება',
  '{from}–{to} of {total}': '{from}–{to}, სულ {total}',
  'Page {page}': 'გვერდი {page}',
  'Not set': 'არ არის მითითებული',
  'Missing': 'აკლია',
  'Yes': 'კი',
  'None': 'არ არის',
  'Assigned': 'მინიჭებულია',
  'Active': 'აქტიური',
  'Inactive': 'არააქტიური',
  'Never': 'არასდროს',
  'Georgian': 'ქართული',
  'English': 'ინგლისური',
  'Russian': 'რუსული',
  'Something went wrong. Please try again.': 'დაფიქსირდა შეცდომა. გთხოვთ, სცადოთ თავიდან.',
  // Dashboard
  'Live figures from the CET catalog and supplier records.': 'მიმდინარე მაჩვენებლები CET-ის კატალოგიდან და მომწოდებლების ჩანაწერებიდან.',
  'Master products': 'ძირითადი პროდუქტები',
  'Published on store': 'გამოქვეყნებული მაღაზიაში',
  'Draft products': 'პროდუქტების მონახაზები',
  'Import rows awaiting review': 'განსახილველი იმპორტის სტრიქონები',
  'Active suppliers': 'აქტიური მომწოდებლები',
  'Missing images': 'სურათის გარეშე',
  'Missing approved translations': 'დამტკიცებული თარგმანის გარეშე',
  'Supplier price changes (30 days)': 'მომწოდებლის ფასების ცვლილება (30 დღე)',
  'Recent imports': 'ბოლო იმპორტები',
  'No supplier files imported yet.': 'მომწოდებლის ფაილები ჯერ არ შემოტანილა.',
  'Start an import': 'იმპორტის დაწყება',
  '{n} rows': '{n} სტრიქონი',
  // Planned modules
  'Future module': 'დაგეგმილი მოდული',
  'This module is planned.': 'ეს მოდული დაგეგმილია.',
  'No sample data is shown here on purpose.': 'სანიმუშო მონაცემები აქ განზრახ არ არის ნაჩვენები.',
  'Customer accounts already register and manage their own profiles. The administrator customer directory is part of the next phase.': 'მომხმარებლები უკვე რეგისტრირდებიან და თავად მართავენ პროფილებს. მომხმარებელთა ადმინისტრაციული რეესტრი შემდეგი ეტაპის ნაწილია.',
  'Company accounts are captured at registration. Company membership management comes with the commerce phase.': 'კომპანიის ანგარიშები რეგისტრაციისას ფიქსირდება. კომპანიის წევრების მართვა დაემატება ვაჭრობის ეტაპზე.',
  'Order submission, status workflow and notifications are delivered in the commerce phase.': 'შეკვეთის გაფორმება, სტატუსების მართვა და შეტყობინებები დაემატება ვაჭრობის ეტაპზე.',
  'Banners, homepage sections, legal pages and SEO editing are scheduled for the content-management phase.': 'ბანერები, მთავარი გვერდის სექციები, სამართლებრივი გვერდები და SEO-ს რედაქტირება დაგეგმილია კონტენტის მართვის ეტაპზე.',
  'Translation management': 'თარგმანების მართვა',
  'The translation workspace (Georgian, English and Russian side by side, missing-translation filters and approvals) is planned. Today translations are edited and approved on each product page.': 'თარგმანების სამუშაო სივრცე (ქართული, ინგლისური და რუსული გვერდიგვერდ, გამოტოვებული თარგმანების ფილტრი და დამტკიცება) დაგეგმილია. ამჟამად თარგმანები რედაქტირდება და მტკიცდება თითოეული პროდუქტის გვერდზე.',
  'AI enrichment': 'AI-ით გამდიდრება',
  'AI enrichment from supplier data and approved supplier links is planned. Every suggestion will show its source and need administrator approval.': 'მომწოდებლის მონაცემებიდან და დამტკიცებული ბმულებიდან AI-ით შევსება დაგეგმილია. ყოველ შეთავაზებას ექნება მითითებული წყარო და დასჭირდება ადმინისტრატორის დამტკიცება.',
  // Brands
  'Brands are also created automatically when a product is published.': 'ბრენდი ავტომატურადაც იქმნება პროდუქტის გამოქვეყნებისას.',
  'Brand name': 'ბრენდის დასახელება',
  'Add brand': 'ბრენდის დამატება',
  'Enter a brand name': 'შეიყვანეთ ბრენდის დასახელება',
  'No brands yet.': 'ბრენდები ჯერ არ არის.',
  // Settings
  'Internal configuration. These values are private.': 'შიდა კონფიგურაცია. ეს მონაცემები კონფიდენციალურია.',
  'Exchange rates to GEL': 'გაცვლითი კურსები ლართან მიმართებით',
  "Used to convert supplier purchase prices into lari for cost and margin calculations. Enter today's rates manually.": 'გამოიყენება მომწოდებლის შესყიდვის ფასების ლარში გადასაყვანად თვითღირებულებისა და მარჟის გამოსათვლელად. შეიყვანეთ დღევანდელი კურსი ხელით.',
  'Save rates': 'გაცვლითი კურსების შენახვა',
  // Pricing
  'Pricing management': 'ფასწარმოქმნის მართვა',
  'Purchase cost versus selling price for the 200 most recently updated products. Confidential.': 'შესყიდვის ფასი და გასაყიდი ფასი ბოლოს განახლებული 200 პროდუქტისთვის. კონფიდენციალურია.',
  'Product': 'პროდუქტი',
  'Total cost (₾)': 'სრული თვითღირებულება (₾)',
  'Selling price (₾)': 'გასაყიდი ფასი (₾)',
  'Markup': 'ფასნამატი',
  'Margin': 'მთლიანი მოგების მარჟა',
  'Gross profit': 'მთლიანი მოგება',
  'Rule-based pricing (by supplier, brand, category, price range) is planned; today prices are set per product and are never changed automatically.': 'ფასწარმოქმნის წესები (მომწოდებლის, ბრენდის, კატეგორიისა და ფასის დიაპაზონის მიხედვით) დაგეგმილია; ამჟამად ფასი თითოეულ პროდუქტზე ცალკე დგინდება და ავტომატურად არასდროს იცვლება.',
  'No products with prices yet.': 'ფასიანი პროდუქტები ჯერ არ არის.',
  // Activity
  'Imports, rollbacks, publications and protected-field changes.': 'იმპორტები, ცვლილებების გაუქმება, გამოქვეყნებები და დაცული ველების ცვლილებები.',
  'No activity yet.': 'აქტივობა ჯერ არ დაფიქსირებულა.',
  // Categories
  'Categories and subcategories': 'კატეგორიები და ქვეკატეგორიები',
  'Unlimited nesting. Names in Georgian, English and Russian.': 'შეუზღუდავი იერარქია. დასახელებები ქართულ, ინგლისურ და რუსულ ენებზე.',
  'Top level': 'ზედა დონე',
  'Add category': 'კატეგორიის დამატება',
  'Hide': 'დამალვა',
  'Show': 'ჩვენება',
  'in {parent}': '— {parent}',
  'Slug: lowercase letters, numbers and hyphens': 'Slug: მხოლოდ ლათინური პატარა ასოები, ციფრები და დეფისი',
  'Enter all three names': 'შეიყვანეთ სამივე დასახელება',
  'Position': 'რიგითობა',
  'No categories yet.': 'კატეგორიები ჯერ არ არის.',
  // Suppliers
  'Private supplier records. Never visible to customers.': 'მომწოდებლების კონფიდენციალური ჩანაწერები. მომხმარებლებისთვის არასდროს ჩანს.',
  'Add supplier': 'მომწოდებლის დამატება',
  'New supplier': 'ახალი მომწოდებელი',
  'Edit supplier': 'მომწოდებლის რედაქტირება',
  'Legal company name': 'კომპანიის იურიდიული დასახელება',
  'Commercial name': 'კომერციული დასახელება',
  'Identification number': 'საიდენტიფიკაციო კოდი',
  'Contact person': 'საკონტაქტო პირი',
  'Email': 'ელ. ფოსტა',
  'Phone': 'ტელეფონი',
  'Payment terms': 'გადახდის პირობები',
  'Delivery terms': 'მიწოდების პირობები',
  'Default currency': 'ძირითადი ვალუტა',
  'Import method': 'იმპორტის მეთოდი',
  'Excel / file import': 'Excel / ფაილის იმპორტი',
  'Secret key / API integration — coming soon': 'საიდუმლო გასაღები / API ინტეგრაცია — მალე',
  'Active supplier': 'აქტიური მომწოდებელი',
  'Internal notes': 'შიდა შენიშვნები',
  'Save supplier': 'მომწოდებლის შენახვა',
  'Supplier': 'მომწოდებელი',
  'Contact': 'კონტაქტი',
  'Currency': 'ვალუტა',
  'Last import': 'ბოლო იმპორტი',
  'Status': 'სტატუსი',
  'No suppliers yet.': 'მომწოდებლები ჯერ არ არის.',
  'Legal name must be at least 2 characters.': 'იურიდიული დასახელება უნდა შეიცავდეს მინიმუმ 2 სიმბოლოს.',
  'Enter a valid email address.': 'შეიყვანეთ სწორი ელ. ფოსტის მისამართი.',
  'Enter a full website address starting with https://': 'შეიყვანეთ ვებგვერდის სრული მისამართი, რომელიც იწყება https://-ით',
  'Check the highlighted values and try again.': 'გადაამოწმეთ შეყვანილი მონაცემები და სცადეთ თავიდან.',
  // New import
  'New product import': 'პროდუქტების ახალი იმპორტი',
  'Upload a supplier file. Nothing reaches the storefront until you approve it in the review workspace.': 'ატვირთეთ მომწოდებლის ფაილი. მაღაზიაში არაფერი გამოჩნდება, სანამ განხილვის სივრცეში არ დაამტკიცებთ.',
  'Choose supplier…': 'აირჩიეთ მომწოდებელი…',
  'File (XLSX, XLS or CSV)': 'ფაილი (XLSX, XLS ან CSV)',
  'Secret key / API import: coming soon. It will be enabled once the supplier provides its API documentation and will use this same review pipeline.': 'საიდუმლო გასაღებით / API-ით იმპორტი: მალე. ჩაირთვება, როცა მომწოდებელი API-ის დოკუმენტაციას მოგვაწვდის, და გამოიყენებს განხილვის იმავე პროცესს.',
  'Worksheets detected: {n}': 'აღმოჩენილი ფურცლები: {n}',
  '{rows} rows · header on row {header} · {links} embedded links': '{rows} სტრიქონი · სათაური {header}-ე სტრიქონში · {links} ჩაშენებული ბმული',
  'Column mapping': 'სვეტების შესაბამისობა',
  'Suggested from column names — review every mapping.': 'შემოთავაზებულია სვეტების სახელების მიხედვით — გადაამოწმეთ თითოეული.',
  'Previously approved template v{v} applied — file structure is unchanged.': 'გამოყენებულია ადრე დამტკიცებული შაბლონი v{v} — ფაილის სტრუქტურა არ შეცვლილა.',
  'Template v{v} applied where columns match. The file structure changed; check the mapping.': 'შაბლონი v{v} გამოყენებულია შესაბამის სვეტებზე. ფაილის სტრუქტურა შეიცვალა; გადაამოწმეთ შესაბამისობა.',
  'The mapping is saved as a versioned template for this supplier.': 'შესაბამისობა ინახება ამ მომწოდებლის შაბლონად, ვერსიის ნომრით.',
  'e.g. {sample}': 'მაგ. {sample}',
  'Compare and open review': 'შედარება და განხილვის გახსნა',
  'Choose a supplier and a file': 'აირჩიეთ მომწოდებელი და ფაილი',
  'Map at least Brand, Model and Purchase price': 'მიუთითეთ სულ მცირე ბრენდი, მოდელი და შესყიდვის ფასი',
  'Staging {n} rows': 'მიმდინარეობს {n} სტრიქონის მომზადება',
  'Comparing with existing supplier and CET products': 'მიმდინარეობს შედარება მომწოდებლისა და CET-ის არსებულ პროდუქტებთან',
  'Could not read this file. Check that it is a valid XLSX, XLS or CSV file.': 'ფაილის წაკითხვა ვერ მოხერხდა. დარწმუნდით, რომ ეს არის სწორი XLSX, XLS ან CSV ფაილი.',
  // Import field labels
  'Ignore': 'იგნორირება',
  'Supplier product ID': 'მომწოდებლის პროდუქტის ID',
  'Supplier SKU': 'მომწოდებლის SKU',
  'Barcode': 'შტრიხკოდი',
  'Product name': 'პროდუქტის დასახელება',
  'Brand': 'ბრენდი',
  'Model': 'მოდელი',
  'Supplier category': 'მომწოდებლის კატეგორია',
  'Purchase price': 'შესყიდვის ფასი',
  'Promotional purchase price': 'შესყიდვის აქციის ფასი',
  'Stock / warehouse': 'მარაგში ხელმისაწვდომობა / საწყობი',
  'Specifications': 'მახასიათებლები',
  'Product URL': 'პროდუქტის ბმული',
  'Image reference': 'სურათის მითითება',
  // Import row validation (parser messages)
  'Brand is missing': 'ბრენდი მითითებული არ არის',
  'Model is missing': 'მოდელი მითითებული არ არის',
  'Purchase price is missing or invalid': 'შესყიდვის ფასი არ არის მითითებული ან არასწორია',
  'Promotional price is not lower than the regular price': 'აქციის ფასი არ არის ჩვეულებრივ ფასზე დაბალი',
  'No product link': 'პროდუქტის ბმული არ არის',
  // Import review
  'Import review': 'იმპორტის განხილვა',
  '{sheets} worksheets · {rows} rows · status: {status}': '{sheets} ფურცელი · {rows} სტრიქონი · სტატუსი: {status}',
  'Re-run comparison': 'შედარების თავიდან გაშვება',
  'Commit approved rows': 'იმპორტის საბოლოო დადასტურება',
  'Apply all approved rows to supplier records? Store prices and published products are not changed.': 'აისახოს ყველა დამტკიცებული სტრიქონი მომწოდებლის ჩანაწერებში? მაღაზიის ფასები და გამოქვეყნებული პროდუქტები არ შეიცვლება.',
  'Import committed: {details}. New master products are drafts until you set a selling price and publish them.': 'იმპორტი საბოლოოდ დადასტურდა: {details}. ახალი ძირითადი პროდუქტები მონახაზად რჩება, სანამ გასაყიდ ფასს არ დაადგენთ და არ გამოაქვეყნებთ.',
  'All rows': 'ყველა სტრიქონი',
  'New product': 'ახალი პროდუქტი',
  'Existing — changed': 'არსებული — შეცვლილი',
  'Existing — unchanged': 'არსებული — უცვლელი',
  'Possible duplicate': 'შესაძლო დუბლიკატი',
  'Uncertain match': 'გაურკვეველი დამთხვევა',
  'Invalid or incomplete': 'არასწორი ან არასრული',
  'Missing from latest file': 'არ არის ბოლო ფაილში',
  'Search brand or model…': 'ძებნა ბრენდით ან მოდელით…',
  'Any decision': 'ნებისმიერი გადაწყვეტილება',
  'Approve selected ({n})': 'მონიშნულის დამტკიცება ({n})',
  'Approve all pending in view': 'ხილული მომლოდინე სტრიქონების დამტკიცება',
  'New': 'ახალი',
  'Updated': 'განახლებული',
  'Invalid / conflict': 'არასწორი / კონფლიქტი',
  'Needs match decision': 'საჭიროებს დამთხვევის გადაწყვეტას',
  'Unchanged': 'უცვლელი',
  'Select page': 'გვერდის მონიშვნა',
  'Select row': 'სტრიქონის მონიშვნა',
  'Source': 'წყარო',
  'Product (proposed name)': 'პროდუქტი (შემოთავაზებული დასახელება)',
  'Promo purchase': 'შესყიდვის აქციის ფასი',
  'Stock': 'მარაგები',
  'Warnings': 'გაფრთხილებები',
  'Decision': 'გადაწყვეტილება',
  'row {n}': '{n}-ე სტრიქონი',
  'Was: {value}': 'იყო: {value}',
  'Supplier link': 'მომწოდებლის ბმული',
  'Existing {value}': 'არსებული {value}',
  'A similar CET product exists. Approving creates a separate product.': 'მსგავსი CET-ის პროდუქტი უკვე არსებობს. დამტკიცებით შეიქმნება ცალკე პროდუქტი.',
  'Approve to mark as no longer supplied. Nothing is deleted.': 'დაამტკიცეთ, რომ მოინიშნოს როგორც აღარ მოწოდებადი. არაფერი წაიშლება.',
  'Approve': 'დამტკიცება',
  'Reject': 'უარყოფა',
  'Exclude': 'გამორიცხვა',
  'No rows match these filters.': 'ამ ფილტრებს არცერთი სტრიქონი არ შეესაბამება.',
  // Import history
  'Permanent audit of every supplier file, with downloadable results.': 'მომწოდებლის ყველა ფაილის მუდმივი აუდიტი, შედეგების ჩამოტვირთვის შესაძლებლობით.',
  'Rollback finished: {details}. Records changed by later imports were left untouched.': 'ცვლილებების გაუქმება დასრულდა: {details}. შემდგომი იმპორტებით შეცვლილი ჩანაწერები ხელუხლებელი დარჩა.',
  'Date': 'თარიღი',
  'Supplier / file': 'მომწოდებელი / ფაილი',
  'Sheets': 'ფურცლები',
  'Rows': 'სტრიქონები',
  'Comparison': 'შედარება',
  'Roll back': 'ცვლილებების გაუქმება',
  'Roll back this import where it is safe to do so?': 'გაუქმდეს ამ იმპორტის ცვლილებები იქ, სადაც ეს უსაფრთხოა?',
  'No imports yet.': 'იმპორტები ჯერ არ არის.',
  'Download results as CSV': 'შედეგების CSV ფაილად ჩამოტვირთვა',
  'Worksheet': 'ფურცელი',
  'Row': 'სტრიქონი',
  'Name': 'დასახელება',
  'Previous purchase price': 'წინა შესყიდვის ფასი',
  'New purchase price': 'ახალი შესყიდვის ფასი',
  'Previous promo': 'წინა აქციის ფასი',
  'New promo': 'ახალი აქციის ფასი',
  'Errors': 'შეცდომები',
  // Products list
  'CET master products. Publishing copies only customer-safe fields to the store.': 'CET-ის ძირითადი პროდუქტები. გამოქვეყნებისას მაღაზიაში გადადის მხოლოდ მომხმარებლისთვის განკუთვნილი ველები.',
  'Search title, brand or model…': 'ძებნა დასახელებით, ბრენდით ან მოდელით…',
  'All statuses': 'ყველა სტატუსი',
  'Selling price': 'გასაყიდი ფასი',
  'Image': 'სურათი',
  'Category': 'კატეგორია',
  'No products yet. Approved imports create draft master products here.': 'პროდუქტები ჯერ არ არის. დამტკიცებული იმპორტები აქ ძირითად პროდუქტებს მონახაზის სახით ქმნის.',
  '{n} products': 'პროდუქტები: {n}',
  // Product editor
  'Save changes': 'ცვლილებების შენახვა',
  'Unpublish': 'გამოქვეყნების გაუქმება',
  'Publish to store': 'მაღაზიაში გამოქვეყნება',
  'Saved. Manually edited fields are now locked against supplier imports.': 'შენახულია. ხელით შეცვლილი ველები ახლა დაცულია მომწოდებლის იმპორტისგან.',
  'Internal title': 'შიდა დასახელება',
  'Choose…': 'აირჩიეთ…',
  'Technical specifications (from supplier — verify before publishing)': 'ტექნიკური მახასიათებლები (მომწოდებლისგან — გადაამოწმეთ გამოქვეყნებამდე)',
  'Only approved languages are shown to customers. Georgian must be approved before publishing.': 'მომხმარებლებს მხოლოდ დამტკიცებული ენები უჩანთ. გამოქვეყნებამდე ქართული თარგმანი უნდა დამტკიცდეს.',
  'Title': 'სათაური',
  'Description': 'აღწერა',
  'SEO title': 'SEO სათაური',
  'SEO description': 'SEO აღწერა',
  'Approved': 'დამტკიცებულია',
  'Supplier offers (private)': 'მომწოდებლების შეთავაზებები (კონფიდენციალური)',
  'Purchase': 'შესყიდვა',
  'Promo': 'აქცია',
  'Cost in GEL': 'სრული თვითღირებულება ლარში',
  'Terms': 'პირობები',
  'Potential profit': 'შესაძლო მოგება',
  'Preferred': 'პრიორიტეტული მომწოდებელი',
  ' (not in latest file)': ' (არ არის ბოლო ფაილში)',
  ' · lowest': ' · ყველაზე დაბალი',
  'The preferred supplier is chosen manually and is never shown to customers.': 'პრიორიტეტული მომწოდებელი ხელით აირჩევა და მომხმარებლებს არასდროს უჩანთ.',
  'No image': 'სურათი არ არის',
  "Upload a real product photograph. Stored in CET's own storage; save to apply.": 'ატვირთეთ პროდუქტის რეალური ფოტო. ინახება CET-ის საკუთარ საცავში; ასახვისთვის შეინახეთ.',
  'Retail selling price (₾)': 'საცალო ფასი (₾)',
  'Promotional selling price (₾)': 'აქციის ფასი (₾)',
  'Corporate selling price (₾)': 'კორპორაციული ფასი (₾)',
  'Additional costs (₾)': 'დამატებითი ხარჯები (₾)',
  'Purchase cost (GEL)': 'შესყიდვის ფასი (₾)',
  'Total acquisition cost': 'შეძენის თვითღირებულება',
  'Gross margin': 'მთლიანი მოგების მარჟა',
  'Target margin %': 'მიზნობრივი მარჟა %',
  'Use {price}': 'გამოყენება: {price}',
  'Suggestions never change the selling price until you save.': 'შემოთავაზება გასაყიდ ფასს არ ცვლის, სანამ არ შეინახავთ.',
  'Field protection': 'ველების დაცვა',
  'No manually locked fields.': 'ხელით დაბლოკილი ველები არ არის.',
  'Unlock': 'განბლოკვა',
  'Title is required': 'სათაური სავალდებულოა',
  'Selling price must be positive': 'გასაყიდი ფასი დადებითი უნდა იყოს',
  'Unpublish this product from the store?': 'მოიხსნას ეს პროდუქტი მაღაზიიდან?',
  'Product not found': 'პროდუქტი ვერ მოიძებნა',
  // Server messages (raised by database functions)
  'Administrator permission required': 'საჭიროა ადმინისტრატორის უფლება',
  'Import is not open for review': 'იმპორტი განხილვისთვის ღია არ არის',
  'Import has already been committed or is not ready': 'იმპორტი უკვე საბოლოოდ დადასტურებულია ან ჯერ მზად არ არის',
  'Supplier records changed after this preview was prepared. Re-run the comparison.': 'მომწოდებლის ჩანაწერები შეიცვალა ამ წინასწარი ნახვის მომზადების შემდეგ. გაუშვით შედარება თავიდან.',
  'Only committed imports can be rolled back': 'ცვლილებების გაუქმება შესაძლებელია მხოლოდ საბოლოოდ დადასტურებული იმპორტისთვის',
  'Set an approved retail selling price before publishing': 'გამოქვეყნებამდე მიუთითეთ დამტკიცებული საცალო ფასი',
  'Choose a category before publishing': 'გამოქვეყნებამდე აირჩიეთ კატეგორია',
  'Add a product image before publishing': 'გამოქვეყნებამდე დაამატეთ პროდუქტის სურათი',
  'Approve the Georgian title and description before publishing': 'გამოქვეყნებამდე დაამტკიცეთ ქართული სათაური და აღწერა',
  'Promotional price must be lower than the retail price': 'აქციის ფასი საცალო ფასზე დაბალი უნდა იყოს',
} as const;

export type AdminKey = keyof typeof ka;
type Vars = Readonly<Record<string, string | number>>;

const kaLookup = new Map<string, string>(Object.entries(ka));

function fill(template: string, vars: Vars | undefined): string {
  if (vars === undefined) { return template; }
  return template.replaceAll(/\{(\w+)\}/gu, (whole: string, name: string) => { const value = vars[name]; return value === undefined ? whole : String(value); });
}

export function translateAdmin(locale: AdminLocale, key: AdminKey, vars?: Vars): string {
  return fill(locale === 'en' ? key : ka[key], vars);
}

// Translates text that arrives at runtime (database messages, stored import warnings); unknown text is shown as is.
export function translateDynamic(locale: AdminLocale, text: string): string {
  if (locale === 'en') { return text; }
  return kaLookup.get(text) ?? text;
}

const statusLabels: Readonly<Record<AdminLocale, Readonly<Record<string, string>>>> = {
  en: { draft: 'Draft', published: 'Published', archived: 'Archived', staging: 'Preparing', review: 'In review', committed: 'Committed', rolled_back: 'Rolled back', pending: 'Pending approval', approved: 'Approved', rejected: 'Rejected', excluded: 'Excluded', new: 'New', changed: 'Changed', unchanged: 'Unchanged', duplicate: 'Duplicate', uncertain: 'Uncertain', invalid: 'Invalid', missing: 'Missing', manual: 'Manual', supplier: 'Supplier', import_committed: 'Import committed', import_rolled_back: 'Import rolled back', product_published: 'Product published', product_unpublished: 'Product unpublished', product: 'Product', supplier_import_job: 'Supplier import', title: 'Title', specs: 'Specifications', category: 'Category', retail_price: 'Retail price', promo_price: 'Promotional price', image: 'Image', translations: 'Translations', created: 'Created', updated: 'Updated', marked_missing: 'Marked missing', products_created: 'Products created', restored: 'Restored', skipped: 'Skipped', all: 'All', total: 'Total' },
  ka: { draft: 'მონახაზი', published: 'გამოქვეყნებული', archived: 'დაარქივებული', staging: 'მზადდება', review: 'განხილვაშია', committed: 'საბოლოოდ დადასტურებული', rolled_back: 'ცვლილებები გაუქმებულია', pending: 'დამტკიცების მოლოდინში', approved: 'დამტკიცებული', rejected: 'უარყოფილი', excluded: 'გამორიცხული', new: 'ახალი', changed: 'შეცვლილი', unchanged: 'უცვლელი', duplicate: 'დუბლიკატი', uncertain: 'გაურკვეველი', invalid: 'არასწორი', missing: 'აკლია', manual: 'ხელით', supplier: 'მომწოდებელი', import_committed: 'იმპორტი საბოლოოდ დადასტურდა', import_rolled_back: 'იმპორტის ცვლილებები გაუქმდა', product_published: 'პროდუქტი გამოქვეყნდა', product_unpublished: 'პროდუქტი მოიხსნა', product: 'პროდუქტი', supplier_import_job: 'მომწოდებლის იმპორტი', title: 'სათაური', specs: 'მახასიათებლები', category: 'კატეგორია', retail_price: 'საცალო ფასი', promo_price: 'აქციის ფასი', image: 'სურათი', translations: 'თარგმანები', created: 'შექმნილი', updated: 'განახლებული', marked_missing: 'მონიშნულია როგორც აღარ მოწოდებადი', products_created: 'შექმნილი პროდუქტები', restored: 'აღდგენილი', skipped: 'გამოტოვებული', all: 'ყველა', total: 'სულ' },
};

// Labels for status codes and other stored identifiers; unknown codes are humanised.
export function statusLabel(locale: AdminLocale, code: string): string {
  return statusLabels[locale][code] ?? code.replaceAll('_', ' ');
}

const intlTag: Readonly<Record<AdminLocale, string>> = { ka: 'ka-GE', en: 'en-GB' };

export function formatAdminNumber(locale: AdminLocale, value: number, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat(intlTag[locale], { maximumFractionDigits }).format(value);
}
export function formatAdminMoney(locale: AdminLocale, value: number): string {
  return `${new Intl.NumberFormat(intlTag[locale], { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} ₾`;
}
export function formatAdminDate(locale: AdminLocale, iso: string): string {
  return new Intl.DateTimeFormat(intlTag[locale], { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso));
}
export function formatAdminDateTime(locale: AdminLocale, iso: string): string {
  return new Intl.DateTimeFormat(intlTag[locale], { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}
const summarySchema = z.record(z.string(), z.json());

// Summary objects such as {"new": 3, "changed": 1} rendered with translated labels.
export function formatSummary(locale: AdminLocale, summary: Json): string {
  const parsed = summarySchema.safeParse(summary);
  if (!parsed.success) { return ''; }
  return Object.entries(parsed.data).map(([key, value]) => { const amount = z.number().safeParse(value); return `${statusLabel(locale, key)}: ${amount.success ? formatAdminNumber(locale, amount.data) : JSON.stringify(value)}`; }).join(' · ');
}
