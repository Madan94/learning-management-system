# CIT LMS course website

The public website displays published courses and branding from the LMS. Enrollment and sign-in links direct learners to the LMS application.

## Local setup

Install dependencies from the repository root and configure this app:

```bash
npm ci
cp apps/website/.env.example apps/website/.env.local
```

Use these local URLs:

```dotenv
NEXT_PUBLIC_LMS_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_WEBSITE_URL=http://localhost:3001
```

Start both applications from the repository root:

```bash
npm run dev
```

Open http://localhost:3001. The LMS must be running at http://localhost:3000 for live course and branding data.

## App-specific commands

From the repository root:

```bash
npm run dev --workspace=cit-lms-website
npm run build --workspace=cit-lms-website
npm run start --workspace=cit-lms-website
```

Branding responses are cached briefly. Reload the page after changing platform settings; server-side changes may take a few minutes to refresh.

See the [project README](../../README.md) for database setup, admin creation, AWS configuration, and production startup.
