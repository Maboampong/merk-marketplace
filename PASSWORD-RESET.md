# Password reset deployment

1. In Supabase Authentication > URL Configuration, set Site URL to https://merk-marketplace.vercel.app and add https://merk-marketplace.vercel.app/reset-password to Redirect URLs.
2. Keep the standard reset email link using {{ .ConfirmationURL }}.
3. Commit src/main.jsx, src/style.css, src/pages/ResetPassword.jsx and vercel.json to the root of your existing GitHub repository.
4. Wait for Vercel to deploy successfully. Request a fresh reset email and open the newest link. Enter matching passwords of at least eight characters and save. Return to MERK and sign in.

The project uses JSX, not TypeScript or React Router. This patch retains the existing Supabase client and default browser recovery flow. Phone password recovery is unchanged. No credentials are included. A production build and live email flow must be tested after deployment.
