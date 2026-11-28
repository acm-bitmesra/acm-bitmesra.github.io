# Deployment Guide — ACM BIT Mesra

Complete instructions for building, deploying, and managing the official ACM BIT Mesra website on **Vercel** (`https://acmbitm.vercel.app`) and **Cloudflare Workers**.

---

## 1. Vercel Deployment (Recommended / Primary)

The platform is natively optimized for **Vercel** with full support for Next.js App Router dynamic routes, server actions, Better Auth, and Neon Serverless PostgreSQL.

### Official Production Domain:
**`https://acm.bitmesra.ac.in`**

Vercel fallback hostname: `https://acmbitm.vercel.app`.

### Vercel CLI Deployment Workflow:

1. **Link to Vercel Project:**
   ```bash
   vercel link
   ```

2. **Configure Environment Variables:**
   Ensure environment variables (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `PUBLIC_SITE_URL`, etc.) are configured in the Vercel dashboard or via CLI:
   ```bash
   vercel env add DATABASE_URL production,preview,development
   vercel env add BETTER_AUTH_SECRET production,preview,development
   vercel env add BETTER_AUTH_URL production,preview,development
   vercel env add PUBLIC_SITE_URL production,preview,development
   ```

3. **Deploy Preview:**
   ```bash
   vercel
   ```

4. **Deploy Production:**
   ```bash
   vercel --prod
   ```

---

## 2. Cloudflare Workers Deployment

Before deploying, ensure you have:
1. **Cloudflare Account:** Access to the Cloudflare account that manages `bitmesra.ac.in`, with `acm.bitmesra.ac.in` available as a custom domain.
2. **Wrangler CLI:** Cloudflare's official command-line interface installed (included in `devDependencies`).
3. **Node.js (v20+) or Bun:** Runtime environment for building Next.js static assets.

---

## 2. Wrangler Configuration (`wrangler.jsonc`)

The deployment configuration is maintained in `wrangler.jsonc`:

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "acm-bitmesra-website",
  "main": "src/worker.ts",
  "compatibility_date": "2024-09-23",
  "compatibility_flags": ["nodejs_compat"],
  "routes": [
    {
      "pattern": "acm.bitmesra.ac.in",
      "custom_domain": true
    }
  ],
  "assets": {
    "directory": "./out",
    "binding": "ASSETS",
    "html_handling": "auto-trailing-slash",
    "not_found_handling": "404-page"
  }
}
```

### Key Parameters:
- `pattern: "acm.bitmesra.ac.in"` with `custom_domain: true`: Cloudflare automatically creates and routes the custom domain to this worker, provisioning a managed SSL certificate.
- `assets.directory: "./out"`: Directs Cloudflare to serve the pre-rendered Next.js static export.
- `html_handling: "auto-trailing-slash"`: Seamlessly resolves both `/events` and `/events/` to `/events.html` or `/events/index.html`.
- `not_found_handling: "404-page"`: Fallback to `./out/404.html` when a resource is not found.

---

## 3. Local Deployment Workflow

### Step 1: Authenticate with Cloudflare

```bash
# Log in to Cloudflare via browser OAuth
npx wrangler login
```

Verify your authenticated account:
```bash
npx wrangler whoami
```

### Step 2: Run Quality & Integrity Tests

Ensure the build compiles cleanly with zero type errors, lint warnings, or broken links:

```bash
bun run test
```

### Step 3: Compile Static Production Assets

```bash
bun run build
```

This generates all 38+ static HTML pages, sitemap, robots, and SVG vectors in the `./out` directory.

### Step 4: Deploy to Cloudflare Workers

```bash
bun run cf:deploy
```

Wrangler uploads the static assets, deploys the edge worker script (`src/worker.ts`), and configures the route `acm.bitmesra.ac.in`.

---

## 4. Cloudflare Dashboard Domain Setup

If configuring manually or verifying status via the web UI:

1. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com).
2. Select **Compute (Workers & Pages)** → Click on **`acm-bitmesra-website`**.
3. Navigate to **Settings** → **Domains & Routes**.
4. Click **Add** → **Custom Domain**.
5. Enter: `acm.bitmesra.ac.in`.
6. Click **Add Custom Domain**. Cloudflare will provision DNS and generate a free edge SSL certificate.

---

## 5. Preview & Staging Deployments

To deploy a preview version without affecting the production domain:

```bash
# Deploy to a development worker URL (e.g. acm-bitmesra-website.<subdomain>.workers.dev)
npx wrangler deploy --env preview
```

---

## 6. Continuous Deployment (GitHub Actions)

To enable automated zero-downtime deployments on every push to `main`, configure `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloudflare Workers

on:
  push:
    branches:
      - main

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Bun
        uses: oven-sh/setup-bun@v2
        with:
          bun-version: latest

      - name: Install dependencies
        run: bun install --frozen-lockfile

      - name: Run Test Suite
        run: bun run test

      - name: Build Next.js Static Export
        run: bun run build

      - name: Deploy to Cloudflare Workers
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
```
