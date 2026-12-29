# JobInfo MP

Next.js App Router directory for government recruitment and exam notices.

## Development

Use Node 22.18+ and npm. Run `npm ci`, copy .env.example to .env.local if no local configuration exists, and run `npm run dev`. Keep real keys out of Git.

Run `npm test`, `npm run lint`, `npm run build` and `npm start` to verify the production build locally.

## Structure

- app/ contains routes, metadata and global styles. Legacy links redirect through next.config.ts.
- components/ contains notice cards, theme, bookmarks and contact controls.
- lib/jobs.ts reads published rows. lib/post.ts normalizes dates, fields and action eligibility.
- data/ contains dated archive snapshots. They are labelled and excluded from the sitemap.
- scripts/ contains import, cleanup and backup commands. tests/ covers listing and data rules.

## Deployment

Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY on the host. The public role needs read access only to published job_posts. Check row-level security in the project before publishing. The two schemas use is_published or status. The existing SQL seed and legacy import scripts target different schemas. Inspect the database first. Do not run a seed against production.

Set NEXT_PUBLIC_SITE_URL to the canonical HTTPS origin. The production fallback is the Netlify URL. Verify HTTPS, redirects, cache headers, /robots.txt and /sitemap.xml after deploy. Set GOOGLE_SITE_VERIFICATION to the Google HTML tag content value, rebuild, verify the URL-prefix property and submit /sitemap.xml. Set NEXT_PUBLIC_GA_ID to enable the optional footer consent control. Test opt-in events in GA Realtime. CONTACT_WEBHOOK_URL is a private HTTPS endpoint accepting name, email and message as JSON.

## Operations

GET /api/health checks the live job feed and returns 503 when unavailable. After deployment, set the GitHub Actions variable JOBINFO_SITE_URL to the HTTPS origin without a trailing slash. The site-health workflow checks every six hours. Enable failed-run notifications. Run Lighthouse on the deployed homepage and a job detail page, including mobile mode. Compare field data separately.

Use `npm run backup:jobs` with a server-only SUPABASE_SERVICE_ROLE_KEY on a trusted machine. Keep the key out of browser settings and chat. The command writes a job_posts JSON export under ignored backups/. It does not cover Auth, Storage, policies or schema. Retain encrypted offsite copies and enable database snapshots in the provider account. Test recovery in a separate database with matching schema, compare counts and sample slugs before any production restore.

`npm run import:jobs` and `npm run cleanup:jobs` default to dry runs. Review changes and take a verified backup before using --apply, --archive or --purge.

## All India recruitment sync

The district recruitment boards configured in data/boards.json provide listing dates and PDF links. Listing expiry is distinct from an application deadline. The app archives closed recruitment posts by Indian calendar date. Only a dated review in data/reviewed.json supplies checked fields for a matching document and listing window. Check revised PDFs and corrigenda manually, including replacements at the same URL.

1. Run `python -B scripts/district_sync.py` for a read-only check. A failed or unrecognised page must be inspected before enabling writes.
2. Apply supabase/district_notices.sql in the correct Supabase project. It creates a separate table and restricted transaction function. Do not rerun the old schema seed.
3. Configure GitHub Actions secrets SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the trusted repository. Never put a service key in client variables. Set repository variable DISTRICT_SYNC to enabled, publish the workflow on the default branch and run it manually once. Inspect the job logs and district_notices before enabling the website feed.
4. Set DISTRICT_SYNC=enabled on the Next.js host and redeploy. Schedule is every six hours. Set the repository variable to disabled to pause writes. The website uses reviewed local entries when the district integration is disabled.

The workflow checks district boards, UPSC active exams and ISRO recruitment separately. Test an individual source with python -B scripts/district_sync.py --board upsc. The website also includes dated entries in data/national.json. No source guarantees comprehensive coverage. Reapply the updated SQL before running the expanded workflow. It makes no AI calls and does not send messages. A successful snapshot archives missing records without deleting them. Failed sources do not replace prior data. Unexpected tables, unsupported PDFs and paginated boards require review. Existing job_posts, Telegram and database backups are independent of this table.
