# Deploying Blossom Inn Lodge to Netlify

This project is pre-configured for **Netlify** (`netlify.toml`, `netlify/functions/api.ts`, and `public/_redirects`).

## 1. Deploy via Git (Recommended)
1. Push this repository to GitHub, GitLab, or Bitbucket.
2. In Netlify, choose **Add new site → Import an existing project**.
3. Netlify automatically detects settings from `netlify.toml`:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Functions directory:** `netlify/functions`
   - **Node version:** `22`
4. Click **Deploy site**.

## 2. Or Deploy via Netlify CLI
```bash
npm install -g netlify-cli
netlify login
netlify init
netlify deploy --build --prod
```

## 3. Firebase Authorized Domain (Required for Google Sign-In)
After Netlify assigns your live URL (for example `your-site.netlify.app` or your custom domain):
1. Open **Firebase Console → Authentication → Settings → Authorized domains**.
2. Click **Add domain** and enter your Netlify domain.
3. Optional: Under **Authentication → Sign-in method**, enable **Email/Password** if you want customers and staff to sign in with email and password in addition to Google Sign-In.

## 4. Optional Netlify Environment Variables
Under **Site configuration → Environment variables**, you may add:
- `ADMIN_PASSCODE` — Persistent server-side passcode for the Admin Passcode Console
- `SESSION_SECRET` — Random 32+ character string for signing serverless tokens
- `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` — Live or test keys from your Razorpay dashboard (when omitted, built-in signed test checkout runs automatically)
