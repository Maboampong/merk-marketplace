# MERK launch update
Replace the repository files with this archive (keep existing environment variables and Git history). No SQL changes in this release. Do not rerun historical SQL scripts.

Changes: shared autocomplete on home, explore and results; expanded search vocabulary, compact model codes, reordered words and limited typo matching; guest-friendly loading errors; responsive location label and centered slogan. Existing photos retained.

Tests: seven Node search assertions passed. Dependency install unavailable offline, so Vercel build and real browser tests are required. Search suggestions are not proof of inventory. Search still retrieves inventory in batches; indexed server-side search is recommended before large-scale growth.

Before launch: Verify guest search and listing detail, category, mobile navigation, listing creation/edit/review, buyer/seller messaging with two separate accounts, password reset, storage and permissions. Verify domain, HTTPS, canonical production URL, robots.txt and sitemap.xml. Submit sitemap to Google Search Console and Bing Webmaster Tools. The existing sitemap covers home and explore only; dynamic listing sitemap and server-rendered listing metadata are future work. No guarantee of indexing. Verify image commercial licenses and privacy/contact policies. 
