# Sign-in with Google, Facebook and Apple, and password-reset email

The code for all of this is in the project and has been tested end to end against
stand-in provider servers. What it needs from you is **keys**, which only you can
create in each provider's console. Until a provider's keys are set, its button shows a
plain message ("…sign-in isn't switched on for this site yet. Please use your email and
password.") instead of failing.

**Admin → Settings → Connections** shows, live, which of these are switched on for the
running site and the exact return address each provider needs.

---

## 0. Set your site address first (everything below depends on it)

In Vercel → Project → Settings → Environment Variables add:

    NEXT_PUBLIC_SITE_URL = https://your-real-domain.com

No trailing slash, no path. Use the address people actually visit (your custom domain
if you have one). Redeploy afterwards. The three return addresses below are built from
this value, and so are the links in password-reset emails.

The return address for each provider is:

    https://your-real-domain.com/api/auth/google/callback
    https://your-real-domain.com/api/auth/facebook/callback
    https://your-real-domain.com/api/auth/apple/callback

It must match **character for character** in the provider console. The most common
reason sign-in "doesn't work" is a mismatch (http vs https, www vs no www, a trailing
slash, or a preview-deployment address instead of the live one).

---

## 1. Google

1. Go to <https://console.cloud.google.com/> and pick (or create) a project.
2. **APIs & Services → OAuth consent screen**: choose *External*, fill in app name, support
   email and developer email. Add the scopes `openid`, `email`, `profile`. Click
   **Publish app** (otherwise only listed test users can sign in).
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   type *Web application*. Under **Authorised redirect URIs** add the Google return
   address above. (Authorised JavaScript origins can stay empty.)
4. Copy the Client ID and Client secret into Vercel:

        GOOGLE_CLIENT_ID     = ...apps.googleusercontent.com
        GOOGLE_CLIENT_SECRET = ...

## 2. Facebook

1. Go to <https://developers.facebook.com/apps/> → **Create app** → use case
   *Authenticate and request data from users with Facebook Login*.
2. **App settings → Basic**: add your domain under *App domains*, a Privacy Policy URL
   (`https://your-real-domain.com/privacy`) and a contact email.
3. **Facebook Login → Settings**: under *Valid OAuth Redirect URIs* add the Facebook
   return address above. Keep *Client OAuth login* and *Web OAuth login* on.
4. **Permissions**: `email` and `public_profile` are available without review.
5. **Switch the app from *Development* to *Live*** (toggle at the top of the dashboard).
   In Development mode only people with a role on the app can sign in. This is the second
   most common reason "Facebook doesn't work".
6. Copy the App ID and App secret into Vercel:

        FACEBOOK_APP_ID     = ...
        FACEBOOK_APP_SECRET = ...

   Optional: `FACEBOOK_GRAPH_VERSION = v21.0` to pin a Graph API version. By default
   Facebook's current version is used.

   Note: Facebook accounts created with a phone number have no email address. Those
   people are told so and asked to use another way to sign in. This is Facebook's rule,
   not a bug.

## 3. Apple

Apple is the strictest. It needs a paid Apple Developer account, **HTTPS** and a real
domain (it refuses `localhost` and plain `http`).

1. <https://developer.apple.com/account> → **Certificates, Identifiers & Profiles**.
2. **Identifiers → App IDs**: create (or reuse) an App ID and tick *Sign in with Apple*.
3. **Identifiers → Services IDs → +**: create a Services ID (e.g. `com.yourname.mkenyaasili.web`).
   Open it, tick *Sign in with Apple* → **Configure**:
   - Primary App ID: the App ID from step 2
   - Domains: `your-real-domain.com` (no https://)
   - Return URLs: the Apple return address above
4. **Keys → +**: create a key with *Sign in with Apple* enabled, linked to your App ID.
   Download the `.p8` file **once** (Apple will not show it again) and note the Key ID.
5. Your Team ID is shown top-right of the developer account page (also under Membership).
6. Add to Vercel:

        APPLE_CLIENT_ID   = com.yourname.mkenyaasili.web      (the Services ID)
        APPLE_TEAM_ID     = ABCDE12345
        APPLE_KEY_ID      = FGHIJ67890
        APPLE_PRIVATE_KEY = -----BEGIN PRIVATE KEY-----\nMIGT...\n-----END PRIVATE KEY-----

   `APPLE_PRIVATE_KEY` may be pasted either with real line breaks or as one line with
   `\n` between the lines. Surrounding quotes are tolerated.

Apple only gives the person's name the **first** time they sign in, so an Apple account
may appear without a name if that first attempt was made elsewhere.

---

## 4. Password-reset (and "your password was changed") email

The site sends mail through [Resend](https://resend.com) over plain HTTPS, so nothing
extra is installed.

1. Create a Resend account and an **API key**.
2. **Domains → Add domain** for the domain you want to send from and add the DNS records
   Resend shows you (SPF/DKIM). Wait until it says *Verified*. Without a verified domain
   Resend only delivers to your own address.
3. Add to Vercel:

        RESEND_API_KEY = re_...
        MAIL_FROM      = Mkenya Asili <hello@your-real-domain.com>
        MAIL_REPLY_TO  = hello@your-real-domain.com      (optional)

How it behaves:

- **Forgot password** always shows the same "Check your email" page, whether or not the
  address has an account, so nobody can use it to find out who is registered.
- The link is valid for 30 minutes and works once. Only a hash of it is stored.
- Using it signs the person out of every other device and sends a "your password was
  changed" notice.
- If mail is **not** configured, production shows "We couldn't send that email" with your
  contact address. It never shows the link on screen. In local development
  (`npm run dev`) with no mail configured, the link is printed on the sent page and in the
  terminal so you can test.
- Limits: 3 reset emails per address and 10 per visitor per hour; 8 wrong passwords per
  account and 40 per visitor per 15 minutes. These counters live in each server's memory,
  so on Vercel they are per server instance: they slow guessing down a lot but are not a
  hard global cap. A shared store (Upstash/Redis) would be the next step if you ever
  need that.

## 5. Orders without a payment gateway

Because a live order used to be marked PAID automatically when no M-Pesa/Pesapal keys were
set, checkout is now **paused** in production until a payment method is configured.
If you want the demo behaviour on a live site on purpose, set `ALLOW_DEMO_ORDERS=1`.

---

## Checklist when a button "doesn't work"

| What you see | Cause |
|---|---|
| "…sign-in isn't switched on for this site yet" | The provider's env vars are missing in Vercel (or you did not redeploy). |
| "…return address registered with Google/Facebook/Apple doesn't match" | Return URI in the console differs from `NEXT_PUBLIC_SITE_URL` + `/api/auth/<provider>/callback`. |
| Facebook works for you but not others | App is still in *Development* mode. |
| Google: "Access blocked / app not verified" | Consent screen is still *Testing*; publish it. |
| Apple: `invalid_client` | Services ID, Team ID, Key ID or key do not belong together; recreate the key. |
| Password reset says "couldn't send" | `RESEND_API_KEY` / `MAIL_FROM` missing or the sending domain is not verified. |

Server logs (Vercel → Logs) print the provider's own error code (never a secret) after
`[oauth]` and the mail provider's reply after `[mail]`.
