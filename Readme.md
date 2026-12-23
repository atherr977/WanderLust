# WanderLust

WanderLust is a full-stack property listings app built with Node.js, Express 5, MongoDB, Mongoose 9, EJS (`ejs-mate`), Passport (local), Joi, and Bootstrap 5.

**Live site:** https://wander-lust-two-delta.vercel.app

## Features

- **Accounts and auth:** Signup, login, logout, persistent sessions stored in MongoDB (`connect-mongo`), and owner/author checks so only owners can edit or delete their listings and only authors can delete their reviews.
- **Listings:** Browse all listings, view details, create, edit, and delete listings with prices formatted in INR (`₹`).
- **Search:** Search listings from the navbar by title, location, or country.
- **Categories:** Filter listings by `Beach`, `Mountains`, `City`, `Farm`, `Lake`, `Camping`, `Heritage`, or `Other`, and pick a category when creating or editing a listing.
- **Reviews and ratings:** Leave ratings (1–5) and comments, delete your own reviews, and see average ratings and review counts on listing cards and detail pages (or "No reviews yet").
- **Wishlist:** Logged-in users can save and unsave listings and view them at `/wishlist`.
- **Buy Me a Noon Chai Cup:** Optional UPI support widget (navbar modal and bottom section) with dynamic QR codes (`qrcode`), copyable UPI ID, `upi://pay` link, pending supporter submissions (`POST /api/supporters`), and manual admin verification at `/admin/supporters`.
- **Error handling and validation:** Client-side Bootstrap validation, server-side Joi validation, invalid ObjectId handling, `wrapAsync`, `ExpressError`, and simple `/privacy` and `/terms` pages.

## Tech Stack

- **Backend:** Node.js (`22.x`), Express 5, CommonJS
- **Database:** MongoDB / MongoDB Atlas, Mongoose 9
- **Sessions & Auth:** `express-session`, `connect-mongo` v6, `passport`, `passport-local`, `passport-local-mongoose`, `connect-flash`
- **Validation & Utilities:** Joi, `method-override`, `dotenv`, `qrcode`
- **Views & Styling:** EJS, `ejs-mate`, Bootstrap 5.3.8, Font Awesome, Plus Jakarta Sans
- **Hosting:** Vercel (zero-config Express; static files in `public/` served by Vercel CDN)

## Project Structure

```text
WanderLust/
├── init/
│   ├── data.js          # Sample listings with categories
│   └── index.js         # Safe seed script (creates/finds demo user)
├── models/
│   ├── listing.js
│   ├── review.js
│   ├── supporter.js
│   └── user.js
├── public/
│   ├── css/style.css
│   └── js/
│       ├── noonchai.js
│       └── script.js
├── routes/
│   ├── listing.js
│   ├── review.js
│   ├── supporter.js
│   ├── user.js
│   └── wishlist.js
├── utils/
│   ├── ExpressError.js
│   ├── middleware.js    # Kept in utils/ so Vercel does not treat it as Routing Middleware
│   └── wrapAsync.js
├── views/
│   ├── admin/supporters.ejs
│   ├── includes/
│   ├── layouts/boilerplate.ejs
│   ├── listings/
│   ├── users/
│   ├── privacy.ejs
│   └── terms.ejs
├── .env.example
├── app.js
├── package.json
├── schema.js
└── vercel.json
```

## Local Setup

1. **Clone the repository and install dependencies**
   ```bash
   git clone https://github.com/atherr977/WanderLust.git
   cd WanderLust
   npm install
   ```

2. **Create a `.env` file** (copy from `.env.example` and fill in your values — never commit `.env`):
   ```env
   MONGO_URL=mongodb://127.0.0.1:27017/wanderlust
   SECRET=your_random_session_secret
   ADMIN_SECRET=your_admin_verification_secret
   ```
   You can generate random values locally with:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. **Seed sample listings (optional, local/empty database only)**
   ```bash
   node init/index.js
   ```
   This script deletes existing listings, creates or finds a `demo` user, and inserts the 29 categorized sample listings. It refuses to run when `NODE_ENV=production` unless you pass `--force`.

4. **Start the server**
   ```bash
   npm start
   ```
   Open `http://localhost:8080`.

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `MONGO_URL` | MongoDB connection string (local MongoDB or MongoDB Atlas). |
| `SECRET` | Secret used to sign Express sessions and encrypt the MongoDB session store. |
| `ADMIN_SECRET` | Secret required to unlock `/admin/supporters` and verify or reject Noon Chai submissions. |
| `PORT` | Optional server port (defaults to `8080`). |

## Deployment (Vercel + MongoDB Atlas)

1. In MongoDB Atlas, make sure your cluster is active and **Network Access** allows `0.0.0.0/0`.
2. Connect this repository to Vercel (zero-config Express reads `app.js` and `vercel.json`, which includes `views/**` in the function bundle while serving `public/` from the CDN).
3. Add `MONGO_URL`, `SECRET`, and `ADMIN_SECRET` in **Vercel Project Settings -> Environment Variables** for both **Production** and **Preview**. Paste only the raw values (no `KEY=` prefix or quotes).
4. Redeploy after saving environment variables.

## Supporter Verification Note

Submissions from the "I've Paid - Add Me to Supporters" form (`POST /api/supporters`) are always saved with `status: "pending"` and never appear publicly automatically. Sign in at `/admin/supporters` using `ADMIN_SECRET` to match each entry against your UPI history before marking it `verified`. Public requests to `GET /api/supporters` return only verified entries and hide UTR numbers.
