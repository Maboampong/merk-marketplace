# MERK Phase 2 — backend, owner security and mobile roadmap

## What is included in this phase
- Supabase/PostgreSQL schema for profiles, roles, categories, advertisements, images, favourites, buyer-seller conversations, messages, reports, reviews and audit logs.
- Row Level Security (RLS) policies; role table has no client-side write policy.
- Single-use owner bootstrap Edge Function, restricted to the verified email `michaelboampon@gmail.com` and a high-entropy secret.
- Frontend Supabase client helpers for authentication, listing creation and browsing.
- Capacitor configuration for a future Android/iOS shell.

This is deployable source code, not a live deployed service. It cannot become live until the owner creates/configures the hosting and Supabase projects, verifies domain control, and supplies credentials privately in the provider dashboards.

## 1. Create the Supabase backend
1. Create a Supabase project in an appropriate region and keep billing/ownership under the MERK business owner.
2. In Authentication > URL Configuration, set the Site URL to `https://merkshop.com.gh` after DNS and HTTPS are working. Add local development callback URLs such as `http://localhost:5173/**`.
3. Open SQL Editor and run `supabase/migrations/001_initial_schema.sql`.
4. In Authentication settings, enable email confirmation. Configure SMTP using a domain-controlled sender before public launch; add phone OTP only after choosing a supported SMS provider.
5. Set password policy, rate limits, CAPTCHA/anti-bot controls and MFA for the owner.

## 2. Provision the owner securely
1. Register `michaelboampon@gmail.com` through the normal Supabase Auth flow and complete email verification. Do not share the password or verification link.
2. Install Supabase CLI and link this local project to the new Supabase project.
3. Generate a cryptographically random secret of at least 32 characters. Store it only as a Supabase Edge Function secret named `MERK_OWNER_BOOTSTRAP_SECRET`. Set `BOOTSTRAP_ALLOWED_ORIGIN=https://merkshop.com.gh`.
4. Deploy the function: `supabase functions deploy bootstrap-owner`.
5. Invoke it once while signed in as the verified designated email, passing the secret in the `x-merk-bootstrap-secret` header and the user's valid access token in `Authorization: Bearer ...`. Use a trusted admin/operator terminal, never browser JavaScript.
6. Confirm the owner role exists in the Supabase SQL editor. Then immediately remove the bootstrap secret and disable/delete the `bootstrap-owner` function. This prevents future owner-role bootstrap attempts.
7. Test with separate buyer and seller accounts. They must not be able to insert, update or delete `user_roles`; only a server-side service-role process can do that.

Never expose the Supabase service-role key, database password, bootstrap secret or signing secrets in the Vite frontend, Git repository, chat, or mobile binary. The public anon key is intended for clients and is safe only when RLS is correctly enabled.

## 3. Configure frontend
1. Copy `.env.example` to `.env.local`.
2. Fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from Supabase Project Settings > API.
3. Install packages with `npm install` and run `npm run dev`.
4. Build with `npm run build`; deploy the generated `dist/` directory to a static host such as Cloudflare Pages or Vercel.

The existing homepage is still a demonstration UI. The helper functions in `src/lib/supabase.js` are the integration layer for replacing local sample listings with real backend queries. Production launch requires completing the UI flows, validating uploaded images, and testing all policies.

## 4. Connect `merkshop.com.gh`
- Sign in to the domain registrar where the domain is held.
- Add the DNS records exactly as provided by the selected host. Do not copy guessed A/CNAME records from an example; hosting providers issue project-specific values.
- Enable HTTPS and verify apex (`merkshop.com.gh`) and `www` behavior.
- Add the final domain and auth callback URLs to Supabase Auth URL allowlist.
- Verify domain ownership and configure domain email (SPF, DKIM, DMARC) before transactional email launch.

I cannot verify registrar ownership from the statement alone and have not changed DNS or deployed anything.

## 5. Mobile app architecture
The suggested first mobile release is a Capacitor wrapper around the shared responsive web frontend. The package identifier is `gh.com.merkshop.marketplace`; confirm availability and legal ownership before store submission.

```bash
npm install @capacitor/core @capacitor/cli
npm install @capacitor/android @capacitor/ios
npx cap init
npm run build
npx cap add android
npx cap add ios
npx cap sync
npx cap open android
npx cap open ios
```

Android builds require Android Studio and a Google Play developer account. iOS builds require macOS/Xcode and an Apple Developer account. Add native push notifications, camera/photo picker, deep links and secure session handling before release. Use the same Supabase backend and authorization rules; never ship service credentials inside the app.

## 6. Marketplace operations and safety before public launch
- Add terms of service, privacy notice, prohibited-items rules, takedown process and Ghana-specific legal review.
- Add listing moderation queue, seller verification, spam/rate limiting, image moderation, abuse reports and owner audit log review.
- Add search indexing, pagination, backups, monitoring, incident response and data export/deletion workflows.
- Add phone/email verification and safety guidance for meeting and direct payment. MERK does not escrow or guarantee direct buyer-seller payments.
- Confirm local tax, consumer protection, data protection and online marketplace obligations with qualified Ghanaian advisers.
- Run penetration tests and authorization tests for all roles before accepting public users.

## Important security review note
This starter is a foundation, not a substitute for a professional security review. In particular, test policy behavior in a staging project, add transaction-safe server-side moderation/admin workflows, and verify that every privileged operation is protected on the server. Keep owner MFA and recovery methods current.
