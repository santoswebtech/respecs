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
