# Contributing to CIT LMS

Use GitHub issues for bugs and feature proposals. Include reproduction steps, expected behavior, and relevant screenshots or logs. Remove credentials and personal data from anything you share.

## Development setup

Follow the [project README](README.md) for prerequisites, environment variables, database migrations, and the first admin account.

```bash
git clone git@github.com:Madan94/learning-management-system.git
cd learning-management-system
npm ci
```

Copy and configure both environment examples, then start the applications:

```bash
cp apps/lms/.env.example apps/lms/.env.local
cp apps/website/.env.example apps/website/.env.local
npm run dev
```

The LMS runs on port 3000 and the public website on port 3001.

## Making changes

1. Create a branch from `main` with a descriptive name.
2. Keep changes focused and follow the surrounding TypeScript and component conventions.
3. Add database changes as new migrations; avoid rewriting migrations already applied to a shared database.
4. Update documentation when configuration or behavior changes.
5. Verify the affected user flow, including permissions and error cases. Add tests where they provide useful coverage.
6. Stop development servers before running `npm run build` in the same checkout.

Production builds currently skip TypeScript validation, and the existing lint scripts need migration from `next lint` to standalone ESLint. Report validation limitations accurately in your pull request.

Keep environment files, access tokens, AWS credentials, and generated build output out of commits. The repository contains credential-free `.env.example` files only.

## Pull requests

Explain the problem, the resulting behavior, and how you checked the change. Include screenshots for visible interface changes and reference related issues. Use clear commit messages such as:

```text
feat: add course progress tracking
fix: handle video playback errors
docs: clarify database setup
```

Be respectful and constructive during review. For institutional information, visit [Chennai Institute of Technology](https://www.citchennai.edu.in/) or contact [info@citchennai.net](mailto:info@citchennai.net).
