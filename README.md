# CV–JD Matcher — Cloudflare Workers + Gemini

The CV–JD Matcher runs as a Cloudflare Worker with static assets. All Gemini requests are proxied through the Worker. The Gemini API key is stored only as a Cloudflare Worker Secret; it is never entered, stored, or exposed in the browser.

## Preserved features

- Paste a job description or upload PDF, DOCX, TXT, or Markdown.
- Upload multiple CVs (PDF, DOCX, TXT, Markdown), select candidates, and run matching.
- Evidence-based requirement assessment, weighted score, summary, gaps, screening questions, and consistency checks.
- Sort results, export CSV, and download candidate reports as PDF or Word.
- Stop an active matching run.

Scanned/image-only PDFs still require OCR before their text can be analyzed, as in the original version.

## Deploy to Cloudflare Workers

Prerequisites: a Cloudflare account, Node.js, and npm.

1. Unzip this project and open a terminal in the project directory.
2. Install Wrangler (or use it through `npx`):

   ```bash
   npm install --save-dev wrangler
   ```

3. Log in:

   ```bash
   npx wrangler login
   ```

4. Set the Gemini key as an encrypted Worker Secret. Do not put it in `wrangler.toml`, `index.html`, GitHub, or a frontend setting:

   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```

   Paste the key when prompted. Wrangler sends it to Cloudflare as a secret.

5. Edit `wrangler.toml` and change `APP_ORIGIN` to the exact public origin where the app will run (for example `https://cv-analyzer.yourdomain.com`). For local development, `http://localhost:8787` is configured.
6. Deploy:

   ```bash
   npx wrangler deploy
   ```

7. Open the Worker URL printed by Wrangler. The app and `/api/analyze` are served from the same origin.

## Local development

Create a `.dev.vars` file in the project root (this file is ignored by Git):

```dotenv
GEMINI_API_KEY="paste-your-key-here"
```

Then run:

```bash
npx wrangler dev
```

Never commit `.dev.vars` or share it.

## Configuration

| Name | Type | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Worker Secret | Central admin-managed Gemini API key (required) |
| `GEMINI_MODEL` | Plain Worker variable | Gemini model; defaults to `gemini-2.5-flash` |
| `APP_ORIGIN` | Plain Worker variable | Exact allowed browser origin; configure before production deployment |

To change the Gemini model, update `GEMINI_MODEL` in `wrangler.toml` and redeploy. The API key itself does not need to change.

## Security notes and production checklist

- The browser calls only `/api/analyze`; it never receives the Gemini API key.
- The Worker validates method, origin, request shape, prompt length, and Gemini configuration.
- A best-effort per-isolate limit of 20 requests per IP per minute is included. This is not a globally consistent rate limiter; for a public production app, add a Cloudflare Rate Limiting rule at the zone/account level and consider Cloudflare Turnstile or authenticated access to prevent third-party usage of your central paid key.
- The app sends extracted CV and JD text to Google Gemini for analysis. Inform users and obtain appropriate consent before uploading candidate personal data.
- Do not expose the Worker API endpoint through a different frontend origin unless `APP_ORIGIN` is set to that exact origin.
- The `/api/health` response reports only whether a key is configured; it never returns the key.

## Smoke tests

After deployment:

```bash
curl -i https://YOUR-WORKER.workers.dev/api/health
```

Expected: HTTP 200 and `{"configured":true}`.

The frontend should show **Secure Gemini service connected**. Test one JD and one text-based CV, then verify the match score, expanded analysis, PDF report, Word report, and CSV export. Also verify that no Gemini key field appears in the page and that browser DevTools network responses contain no API key.

## Original limitations retained

- Scanned/image-only PDFs are not OCR processed.
- PDF report text remains Latin-character limited; Word reports support Unicode.
- Match scores support screening and must not be treated as an automated final hiring decision.


## Local browser persistence
The app saves the job description, candidate CV text, selections, and analysis reports in IndexedDB in the current browser. Data remains after refresh/restart until manually removed, but is not synced across devices and can be lost if browser site data is cleared. The first successful analysis for a JD stores a fixed requirement rubric; subsequent candidates for that exact JD use the same criteria. Exact CV+JD pairs reuse a cached analysis result to keep repeat scores stable.
