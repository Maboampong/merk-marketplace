1. In Supabase SQL Editor run the complete supabase/safety-user-search.sql file before deploying the frontend. It adds a separate staff-checked RPC without changing existing functions or alerts.
2. Replace src/components/AccountSafety.jsx in GitHub main with the supplied file, or deploy the full ZIP. Wait for Vercel Ready.
3. Open My MERK > User Management & Safety. Search at least two characters of a name or UID, select the matching user, and confirm the UID before applying a decision. Results are limited to 20 and search is delayed 350 ms to avoid unnecessary requests.
4. Test full UID, partial UID, partial name, no match, clear selection, and a nonstaff RPC call (must be denied). Test a warning/restriction and restoration only on a controlled test account; verify appeal handling and server-side enforcement. Review or remove test alerts separately.
Existing email configuration is unchanged. Production build and live SQL execution were not verified in the preparation environment.
