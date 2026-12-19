# MERK Marketplace — starter project

A responsive Ghana-focused classified marketplace frontend, branded independently as MERK.

## Included
- Responsive marketplace homepage and navigation
- 16 broad listing categories
- Search, category and location filtering
- Sample product cards and favourites (in-memory demo)
- Listing submission modal (adds a demo listing in the browser session)
- Safety-oriented product discovery presentation
- Responsive mobile layout

## Important status
This is a **front-end starter/demo**, not a production marketplace. Demo listings are local React state and are not shared with other visitors. Authentication, persistent database, image storage, messaging, moderation, payments, notifications, owner provisioning, and mobile-store builds still need backend configuration and testing.

The supplied `merkshop.com.gh` domain was not reachable during the initial check. Domain ownership and DNS control must be confirmed before deployment. No live website URL can be created from source code alone.

## Run locally
Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Build:
```bash
npm run build
npm run preview
```

## Suggested production architecture
- Frontend: this React/Vite app (or migrate to Next.js for SEO/server rendering)
- Backend: Supabase or a managed PostgreSQL API
- Authentication: email/password plus verified phone OTP; owner MFA
- Database: PostgreSQL with row-level security
- Images: private upload pipeline with moderation and public optimized derivatives
- Messaging: authenticated database-backed conversations and realtime updates
- Hosting: Vercel, Cloudflare Pages, or equivalent
- Mobile: Capacitor wrapper or React Native app sharing the same backend

## Owner-only access — required setup
1. Create the production backend project under an account controlled by the MERK owner.
2. Add the owner user through a trusted server-side provisioning process.
3. Assign the `owner` role only from a server-side admin context/service role.
4. Enforce owner checks in database policies and server endpoints. Never trust a role supplied by a browser.
5. Enable MFA and recovery controls for the owner.
6. Keep service-role keys and other secrets in server environment variables only; never put them in frontend source code.

A role model should include `owner`, `admin`, `moderator`, `seller`, and `buyer`. The owner can grant scoped permissions to staff. Do not create a public owner-registration route.

## Suggested database entities
`profiles`, `user_roles`, `categories`, `listings`, `listing_images`, `favorites`, `conversations`, `messages`, `reports`, `reviews`, `seller_verifications`, `promotions`, `audit_logs`.

## Launch checklist
- Confirm domain ownership and registrar access
- Choose hosting and backend providers
- Set up Ghana cedi (GHS) pricing and region/district taxonomy
- Add terms, privacy policy, prohibited-items policy and seller rules
- Configure backups, rate limiting, anti-spam, image scanning and audit logs
- Test authorization with buyer/seller/moderator/admin/owner accounts
- Configure Google Play and Apple Developer accounts and app signing
- Complete store privacy disclosures and review requirements

## Domain
Target domain: `https://merkshop.com.gh` (not verified or connected by this source package).

## Phase 2 backend and mobile architecture
See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for Supabase setup, the protected one-time owner bootstrap process, domain deployment, and Capacitor Android/iOS architecture. The database migration is in `supabase/migrations/001_initial_schema.sql` and the one-time Edge Function is in `supabase/functions/bootstrap-owner/`.
Cloudflare deployment configuration updated.
