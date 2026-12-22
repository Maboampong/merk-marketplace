# MERK AdSense V2
Upload the api, public and src folders at the repository root. This replaces the earlier patch; do not install both. No SQL or database changes. Existing styles, ads.txt, routes and image compression remain unchanged.

Guest Sell on MERK now opens an informational preview; posting still requires authentication and moderation. Admin moderation has Pending and Active tabs, 20 rows per page. Active is read-only with public detail links; pending retains existing approval and decline actions. Existing database role policies still apply.

Optional Analytics: obtain the actual G- measurement ID from GA4 Admin > Data streams > Web stream. Add VITE_GA_MEASUREMENT_ID in Vercel and redeploy. Analytics is disabled without the ID or optional-cookie acceptance. This basic tracking records initial and browser history navigation visits, not every SPA action. Verify Realtime after accepting cookies. Ads remain disabled pending approval and placement/consent review.

After Vercel Ready: test guest browsing, Sell preview, login, listing submission, admin tabs, guides, sitemap and ads.txt. Inspect listing descriptions and image rights manually. Request AdSense review only after checks. No approval guarantee. Full production build and live tests not performed; existing Node tests and JSX parser checks passed.
