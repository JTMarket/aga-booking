# Afro Groove Agency — Booking System

A full-stack booking system for Afro Groove Agency. Covers DJ bookings, event production, artist features, and music licensing — with Stripe payments and a live admin dashboard.

---

## What's included

| File | Purpose |
|---|---|
| `server.js` | Express backend — API, booking store, Stripe integration |
| `public/index.html` | Client-facing booking form (embed on your website) |
| `public/admin.html` | Admin dashboard for you and your team |
| `.env.example` | Environment variable template |

---

## Quick start (local)

```bash
# 1. Install dependencies
npm install

# 2. Set up environment
cp .env.example .env
# Edit .env with your Stripe key and admin password

# 3. Start the server
npm start

# 4. Open in browser
# Booking form: http://localhost:3000
# Admin dashboard: http://localhost:3000/admin.html
```

---

## Admin login

Default password: `aga-admin-2025`

**Change this** in your `.env` file before going live:
```
ADMIN_PASSWORD=your-secure-password-here
```

---

## Stripe setup

1. Create a free account at [stripe.com](https://stripe.com)
2. Go to Dashboard → Developers → API keys
3. Copy your **Secret key** (starts with `sk_test_` for testing, `sk_live_` for production)
4. Add it to `.env`:
   ```
   STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxx
   ```
5. Also add your **Publishable key** to `public/index.html` where you see `Stripe('pk_test_...')`

---

## Embedding on your website

### Option 1 — Full page embed (iframe)

Host this app and embed the booking form on your website with one line:

```html
<iframe 
  src="https://your-booking-app.com" 
  width="100%" 
  height="800px" 
  style="border:none; border-radius:12px;"
></iframe>
```

Works on: Squarespace, Wix, Webflow, WordPress, Framer, any website.

### Option 2 — Standalone link

Share the direct URL anywhere — Instagram bio, WhatsApp, email, etc.

---

## Deployment options

### Vercel (free, easiest for frontend)
```bash
npm install -g vercel
vercel --prod
```

### Railway ($5–10/month, best for full-stack)
1. Create account at [railway.app](https://railway.app)
2. Connect your GitHub repo
3. Add environment variables in Railway dashboard
4. Deploy — Railway auto-detects Node.js

### Render (free tier available)
1. Connect GitHub at [render.com](https://render.com)
2. Create a new Web Service
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables

---

## Upgrading to a real database

The current system uses **in-memory storage** — data resets when the server restarts. For production, upgrade to Supabase (free tier):

1. Create a project at [supabase.com](https://supabase.com)
2. Create a `bookings` table with the fields in `server.js`
3. Replace the `bookings` array with Supabase queries
4. Add `SUPABASE_URL` and `SUPABASE_KEY` to `.env`

---

## Admin dashboard features

- Live booking pipeline with status tracking
- Filter by status: Pending / Proposal sent / Confirmed / Completed / Cancelled
- Search by name, email, or reference
- Click any booking to open the detail drawer
- Update status with one click
- Log deposit amounts and payment status
- Add internal notes
- Assign bookings to team members
- Full timeline audit trail
- Dashboard with service and status breakdown charts

---

## Adding email notifications (optional)

Install Resend (free tier = 100 emails/day):
```bash
npm install resend
```

Then add to `server.js` after a booking is created:
```js
const { Resend } = require('resend');
const resend = new Resend(process.env.RESEND_API_KEY);

await resend.emails.send({
  from: 'bookings@afrogrooveagency.com',
  to: booking.email,
  subject: `Booking confirmed — ${booking.ref}`,
  html: `<h1>Hi ${booking.firstName}, your booking reference is ${booking.ref}</h1>`
});
```

---

## Support

Built for Afro Groove Agency. Extend as your business grows.
