# CIT LMS

CIT LMS is the learning management platform for Chennai Institute of Technology. It includes an admin and learner application, plus a public website for browsing published courses.

- **Institution:** [Chennai Institute of Technology](https://www.citchennai.edu.in/)
- **Contact:** [info@citchennai.net](mailto:info@citchennai.net)

## Applications

| Application | Directory | Local URL |
| --- | --- | --- |
| LMS | `apps/lms` | http://localhost:3000 |
| Course website | `apps/website` | http://localhost:3001 |
| Admin sign-in | — | http://localhost:3000/auth/admin/login |
| Learner sign-in | — | http://localhost:3000/auth/learner/login |

The project uses Next.js 16, React 19, TypeScript, Tailwind CSS, Supabase, npm workspaces, and Turborepo. Optional AWS services provide file storage and video processing.

## Features

- Admin, instructor, and learner accounts
- Course authoring with text, video, resources, and quizzes
- Course publishing and enrollment
- Learner progress and completion tracking
- PDF completion certificates
- Platform branding, dark mode, and page metadata
- Private S3 storage with authenticated document downloads
- Public image and video delivery, including video byte ranges

Payments are not configured for the current deployment. Payment-related source code is retained, but no payment credentials are required for free courses.

## Requirements

- Node.js **20.9 or later**
- npm **10 or later**
- A Supabase project
- An AWS account if you want uploads and stored media

## 1. Install

```bash
git clone git@github.com:Madan94/learning-management-system.git
cd learning-management-system
npm ci
```

Run npm commands from the repository root unless a different directory is shown. Installation also copies the PDFKit fonts used for certificates.

## 2. Configure environment variables

```bash
cp apps/lms/.env.example apps/lms/.env.local
cp apps/website/.env.example apps/website/.env.local
```

Edit `apps/lms/.env.local` and provide your Supabase credentials:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY

NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_WEBSITE_URL=http://localhost:3001
```

`NEXT_PUBLIC_SUPABASE_URL` is the **HTTPS project API URL**. A PostgreSQL connection string belongs in the server-only `DATABASE_URL` variable if you use database tooling; the app accesses data through Supabase's API.

The website configuration should point to the LMS:

```dotenv
NEXT_PUBLIC_LMS_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_WEBSITE_URL=http://localhost:3001
```

Keep real credentials in `.env.local`. The repository includes only example files. Service-role keys, AWS credentials, personal access tokens, and admin passwords must stay out of Git.

## 3. Initialize the database

For a **fresh Supabase project**, open its SQL Editor and run these files in order:

1. [`database_setup.sql`](apps/lms/supabase/migrations/database_setup.sql)
2. [`202611280001_runtime_setup.sql`](apps/lms/supabase/migrations/202611280001_runtime_setup.sql)
3. [`202611280002_cit_branding.sql`](apps/lms/supabase/migrations/202611280002_cit_branding.sql)

Complete all three before creating users. The first file creates the application tables; the second aligns authentication, access policies, settings, and payment columns with the current app; the third initializes CIT LMS branding.

The initial schema creates triggers and policies and is not designed to be run repeatedly against an existing database. Existing installations should apply only migrations they have not already applied, after reviewing them.

In Supabase Auth, configure the Site URL as `http://localhost:3000` and allow the local application's redirect URLs, including password recovery. Hosted Auth email settings are managed separately in Supabase.

### Create the first admin

1. Create an email/password user in Supabase Authentication. Confirm the email, or use Auto Confirm when creating the local development account.
2. Promote that user's generated profile in the SQL Editor:

```sql
UPDATE public.profiles
SET user_type = 'admin'
WHERE email = 'YOUR_ADMIN_EMAIL';
```

3. Sign in at http://localhost:3000/auth/admin/login using that account's password.

There are no shared admin credentials in this repository. Public signup creates learner accounts.

## 4. Run locally

```bash
npm run dev
```

This starts both applications on their fixed ports:

- LMS: http://localhost:3000
- Website: http://localhost:3001

Sign in as an admin, create a course, and publish it to make it visible on the course website. A new database starts without courses.

### Run a single application

```bash
npm run dev --workspace=cit-lms-app
npm run dev --workspace=cit-lms-website
```

Run these in separate terminals if you want both applications without Turborepo.

## Production build

Stop development servers before building into the same `.next` directories:

```bash
npm run build
npm start
```

`npm start` serves both production builds on ports 3000 and 3001. It requires a successful build first. For hosting, set each app's URLs to its deployed addresses and configure the environment on the server before building and starting it.

## AWS storage and video

Database-backed course management works without AWS. Uploads, stored images, documents, and videos require a configured bucket and credentials.

The [AWS setup guide](infra/README.md) explains the CloudFormation template and local AWS profiles. The current infrastructure configuration uses **Mumbai (`ap-south-1`)**.

A profile-based local configuration looks like this:

```dotenv
AWS_REGION=ap-south-1
AWS_PROFILE=cit-lms-app
AWS_S3_BUCKET_NAME=YOUR_STACK_BUCKET_NAME
AWS_MEDIA_PROXY=true
AWS_MEDIACONVERT_ROLE_ARN=YOUR_STACK_VIDEO_ROLE_ARN
```

Leave `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `AWS_SESSION_TOKEN` blank when using an AWS profile or an attached role. Alternatively, provide appropriate AWS credentials through the SDK's supported credential providers.

With `AWS_MEDIA_PROXY=true`, S3 remains private and the LMS streams public course media through `/api/media/`. Downloadable resources and issued certificates use authenticated endpoints. Browser uploads use presigned S3 URLs and require bucket CORS rules for the application origins.

### Optional AWS services

- **MediaConvert:** automatic HLS conversion requires MediaConvert activation in the selected region. Original MP4 upload and playback work without conversion.
- **CloudFront:** enable it after the AWS account is verified for CloudFront. Set `AWS_CLOUDFRONT_DOMAIN` to the distribution's hostname.

The deployed account has required additional activation for MediaConvert and verification for CloudFront. These restrictions do not prevent S3 storage or MP4 playback through the LMS.

### Check S3 integration

After configuring AWS:

```bash
cd apps/lms
npx tsx --env-file=.env.local scripts/test-s3-integration.ts
```

The script checks the configured bucket, uploads a small temporary file, reads it, and deletes it. It uses real AWS services.

## Email configuration

Supabase authentication emails and application notifications are separate:

- **Authentication emails:** manage confirmation and password-reset delivery and templates in Supabase Auth.
- **Application notifications:** the code supports SendGrid. Configure `SENDGRID_API_KEY`, a verified `SENDGRID_FROM_EMAIL`, `SENDGRID_FROM_NAME`, and `SENDGRID_REPLY_TO` when enabling notifications.

The current setup does not configure an email provider or change hosted Supabase email templates. Frontend CIT branding is independent of those email settings.

## Commands

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the locked workspace dependencies |
| `npm run dev` | Run both development servers |
| `npm run build` | Build both applications |
| `npm start` | Run both production builds |
| `npm run clean` | Remove generated application build directories |

The current Next.js configurations skip TypeScript validation during production builds. The existing lint scripts use the legacy `next lint` command and need migration to standalone ESLint before they can be used as a Next.js 16 CI check. A successful build therefore does not mean that strict type checking or linting has passed.

## Project structure

```text
apps/
  lms/
    app/                  Admin, learner, authentication, and API routes
    components/           LMS interface components
    lib/                  Supabase, AWS, certificates, and application utilities
    public/branding/      CIT LMS logos and favicon
    scripts/              Database and storage utilities
    supabase/migrations/  Database schema and follow-up migrations
  website/
    app/                  Public course website and LMS API proxies
    components/           Website interface components
    public/branding/      CIT LMS logos and favicon
infra/
  aws.yaml                Private S3 storage, optional CloudFront, and IAM resources
  README.md               AWS deployment and credential configuration
scripts/                  Repository utility scripts
```

## Troubleshooting

| Problem | Check |
| --- | --- |
| Invalid Supabase URL | Use the HTTPS API URL, not `postgresql://...` |
| Missing table or schema-cache error | Apply the database migrations in order |
| Admin sign-in redirects to the learner portal | Confirm the profile has `user_type = 'admin'` |
| Website cannot load courses | Start the LMS and check `NEXT_PUBLIC_LMS_URL` |
| No courses appear | Publish a course from the admin course builder |
| Upload or AWS credential errors | Check the bucket, region, profile, and IAM permissions |
| MediaConvert subscription-required error | Complete AWS service activation; MP4 playback remains available |
| CloudFront account-verification error | Complete verification through AWS Support |
| A port is already in use | Stop the server using port 3000 or 3001 before starting another instance |
| Branding looks stale | Reload the browser; the website also caches branding responses briefly |

## License

This project is distributed under the [GNU Affero General Public License v3.0](LICENSE).
