<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/6af62c6b-2538-4154-ac01-31b8e77ea3dd

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Set `CENSUS_API_KEY` and `FRED_API_KEY` in the root `.env`. Get keys from [Census](https://api.census.gov/data/key_signup.html) and [FRED](https://fred.stlouisfed.org/docs/api/api_key.html). These enable ACS rent/income estimates and live FRED macro data.
4. Run the app:
   `npm run dev`

## Deploy to Firebase

Set the `CENSUS_API_KEY` and `FRED_API_KEY` secrets with `firebase functions:secrets:set CENSUS_API_KEY` and `firebase functions:secrets:set FRED_API_KEY`. Install the Cloud Functions dependencies with `npm install --prefix functions`, then deploy Hosting and the API function with `firebase deploy --only hosting,functions`. The Functions predeploy step builds the API bundle; Firebase Hosting routes `/api/**` to that function before applying the SPA fallback.

## Firebase Authentication and account security

The app requires Firebase Authentication email/password sign-in before rendering market views. On startup it waits for Firebase to restore the current session, then shows the sign-in/sign-up screen if there is no authenticated user. Account profile names live in Firebase Authentication. Admin user management is performed by authenticated Cloud Functions using the Firebase Admin SDK; admin status is an Auth custom claim and cannot be granted from the browser. Self-service account deletion is not currently available; admins can delete non-admin Firebase Authentication accounts. There is no per-user Firestore data to delete.

### Firebase Console setup

1. Select the intended Firebase project and register the production web app under **Project settings → General → Your apps**. Copy its web configuration to the `VITE_FIREBASE_*` variables in your local environment. These browser config values are not secrets; never put service-account keys or Admin SDK credentials in a `VITE_*` variable. Restrict the web API key to your production/development HTTP referrers and the Firebase APIs this app uses; this is defense-in-depth, not an authorization boundary.
2. Open **Authentication → Sign-in method** and enable **Email/Password**. Keep email-link/passwordless sign-in disabled unless you intentionally add that flow.
3. Under **Authentication → Settings**, enable email-enumeration protection and use a strong password policy (at least 12 characters). Review the **Templates** for email verification and password reset, set a recognizable sender name, and ensure the production domain is authorized.
4. In **Authentication → Settings → Authorized domains**, allow only the production hostnames and the local development hostnames you use. Remove unused domains.
5. In **Google Cloud Console → IAM**, grant the operator who bootstraps admins only the Firebase Authentication Admin role needed for that task. Protect that Google account with MFA and avoid downloading or committing service-account keys.
6. In **App Check**, register the web app with reCAPTCHA Enterprise, add your production domain to the reCAPTCHA Enterprise key, and set `VITE_FIREBASE_APPCHECK_SITE_KEY`. The user-administration callable functions enforce App Check as well as admin custom-claim authorization. Monitor valid traffic before enforcing App Check for Firebase Authentication in the console. For local development, register a debug token in App Check and set `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN` only in an uncommitted local environment file; never use debug tokens in production.
7. There is no Firestore or Storage account data in this implementation. If either is added later, deploy deny-by-default rules first and grant users access only to their own documents. Never treat hidden UI or a client-side `admin` value as authorization.
8. Enable MFA for administrator accounts (Identity Platform may be required for your project), review Authentication and Cloud Functions audit logs, configure billing budgets/alerts, and use a separate Firebase project for development.

### Bootstrap the first administrator

Configure Firebase web app settings and App Check before deploying the account-management functions. Enable Email/Password, create the initial account through Sign up, then have that person verify their email. A trusted operator can then grant the admin custom claim with Application Default Credentials:

```sh
gcloud auth application-default login
npm --prefix functions run admin:claim -- --project FIREBASE_PROJECT_ID --uid FIREBASE_AUTH_UID
```

Find the UID in **Authentication → Users**. The account must sign out and sign in again before the claim appears in its ID token. To remove an admin claim, use the same command with `--revoke`. Admins can create non-admin accounts, send password setup/reset emails, view paginated non-admin accounts, edit email/display name or disable accounts, and delete non-admin accounts. The Functions reject unverified callers and never expose admin management to ordinary users.
