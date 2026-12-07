# FarmRent

## Run locally

1. Install dependencies with `npm install`.
2. Create a Firebase project in the [Firebase Console](https://console.firebase.google.com/).
3. In **Project settings**, register a web app and copy its API key, auth domain, project ID, and app ID.
4. In **Authentication → Sign-in method**, enable **Email/Password**.
5. Create a Firestore database and publish the rules from [`firestore.rules`](./firestore.rules).
6. Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey).
7. If `.env` does not exist, copy `.env.example` to `.env`. Otherwise, keep the existing file and add the four Firebase settings below, preserving your existing Gemini settings.
8. Run `npm start` and open [http://localhost:3000](http://localhost:3000).

```dotenv
REACT_APP_FIREBASE_API_KEY=your-web-api-key
REACT_APP_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your-project-id
REACT_APP_FIREBASE_APP_ID=your-web-app-id
```

`npm start` runs the React app and its local API server together. The key stays in
the server environment and is never included in the browser bundle. Do not commit
`.env` or expose this development server publicly.

Firebase Auth manages email/password accounts. Firestore stores account roles,
equipment listings, and farmer booking requests. Firebase web-app settings are
used by the browser app; Firestore rules enforce the owner/farmer permissions.
If Firebase is not configured, account creation and sign-in are disabled.

The Crop Advisor sends the selected crop, farm location, and optional field
conditions to Gemini. Its recommendations are general guidance; verify important
decisions with a local agricultural extension expert. If Gemini reports temporary
high demand, the API retries once with a fallback model.

Existing browser-only accounts, sample listings, and in-memory bookings are not
migrated to Firebase. Recreate accounts and equipment listings after setup.

## Other scripts

- `npm test` runs the React tests.
- `npm run test:api` tests the Gemini API proxy.
- `npm run build` creates the production frontend bundle.
