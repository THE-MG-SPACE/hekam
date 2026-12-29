# SHREEM Sewing Machine Co.

The SHREEM Sewing Machine Co. website is built with Next.js 16, React, TypeScript, and Tailwind CSS. Its `/admin` area manages the live product catalog and showroom contact information.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The development-only admin login is:

- URL: `http://localhost:3000/admin`
- Username: `admin`
- Password: `SewingAdmin2026!`

These fallback credentials are disabled in production. Do not use them on a public deployment.

## Admin features

- Add, edit, and delete products; assign brand/category, description, and tags.
- Upload up to 10 JPEG, PNG, WebP, or GIF photos per product (5 MB each), choose the main photo, and let visitors switch between photos on each product card.
- Mark products as featured; featured items are emphasized on the public catalog.
- Edit the showroom address, phone, WhatsApp, email, Instagram, opening hours, and Google Maps links.
- Change the admin password from the **Security** tab; changing it signs out active sessions.

Changes are saved on the server and appear on the public site without a rebuild.

## Data storage

This project does **not** use a SQL database, so there are no database tables or database dashboard. It stores editable site content in `site-content.json` inside `SITE_DATA_DIR` (default: `./data/site-content.json`). Product records are in the `products` array, and showroom details are in the `contact` object. Uploaded images are in the sibling `uploads/` directory; admin credentials are stored separately as a salted hash in `admin-credentials.json`.

On Hostinger, use File Manager or SSH to open the directory configured by `SITE_DATA_DIR`. The initial product list in `src/lib/site-content.ts` is only used to create `site-content.json` the first time; the public pages read the saved file afterward, including the homepage hero image and the catalog. You can also view and edit products and contact details from `/admin`.

## Hostinger deployment

Deploy this as a persistent Node.js application, using Node.js 22 or newer and the `npm run build` / `npm start` commands. The application needs a writable, persistent directory for its content file and uploaded images. In Hostinger's Node.js application environment settings, configure:

- `NODE_ENV=production`
- `ADMIN_USERNAME` — your chosen admin username
- `ADMIN_PASSWORD` — a unique password with at least 12 characters
- `ADMIN_SESSION_SECRET` — a secret with at least 32 characters (generate one with `openssl rand -base64 48`)
- `SITE_DATA_DIR` — an absolute path to a persistent, writable directory, for example `/home/your-user/shreem-site-data`

The root `.npmrc` includes development dependencies during installation because `next build` needs TypeScript and the Tailwind PostCSS plugin even when the hosting environment uses `NODE_ENV=production`.

Keep `SITE_DATA_DIR` the same across restarts and deployments. The app creates `site-content.json`, `admin-credentials.json`, and an `uploads/` folder there on first run. `ADMIN_USERNAME` and `ADMIN_PASSWORD` initialize the first admin account; after that, password changes made in the Security tab are stored as salted password hashes in `admin-credentials.json`. Back up this directory; it contains your edited content, admin credentials hash, and uploaded images. Do not store it in a deployment folder that Hostinger replaces during redeploys, and do not commit production credentials.

## Commands

```bash
npm run lint
npm run build
npm start
```
