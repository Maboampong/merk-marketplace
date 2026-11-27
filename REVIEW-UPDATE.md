# MERK review update
Deploy this complete archive to the existing GitHub repository. Preserve Vercel environment variables and SMTP. The live database guard was updated to allow draft → pending_review only for the seller; approval remains staff-only. Categories are loaded from the existing database, with retry and visible errors. No fake category IDs are used.

Owner setup: in Supabase Authentication > Users, copy the UUID of your own verified account. In SQL Editor run the following after replacing the placeholder with that UUID:

```sql
insert into public.user_roles (user_id, role) values ('YOUR-USER-UUID', 'owner') on conflict do nothing;
```

Never assign owner to a buyer account. Sign out and back in, open My MERK > Moderation, inspect the seller, category, description, price, location and photos, then approve or reject. Test with a separate ordinary seller account. Drafts are not sent for moderation until uploads and photo records are saved. Test failed uploads, category retry, ten photos, and public visibility before launch.

Build not verified: npm registry DNS unavailable in editing environment. No authenticated browser test performed. Existing core auth, reset, styles and deployment configuration preserved. Do not run older SQL files blindly.
