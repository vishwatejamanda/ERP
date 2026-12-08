# Micron Employee Portal
A standalone, fictional HR learning application built with Next.js App Router, TypeScript, Tailwind, a shadcn-style Button, Radix dropdown, Recharts, Prisma and SQLite.

## Local setup
Use Node 22 LTS, npm and a writable local folder. Extract the project, open a terminal beside package.json, then run:

```sh
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Open the URL printed by Next.js. To use port 3001 explicitly, run `npm run dev -- -p 3001`. Internet access is required for package installation. During installation the app downloads the supplied white logo to public/assets/micron.svg. Retry with `node public/assets/download.mjs`. The login page can use a text logo and system fonts offline.

## Demo accounts
Use the temporary password **Orbit-Learn-2026!** with any newly seeded account. Each user must choose a different password of at least 12 characters on first sign-in. Use a password specific to this demo.

| Role | Email |
|---|---|
| Employee | Vishwatejamanda@Micronin.onmicrosoft.com |
| Manager | meera.rao@example.test |
| HR administrator | kiran.das@example.test |

The primary employee reports to Meera. The seed creates 30 people, including three managers and one HR administrator. Reseeding preserves passwords and employee edits. The SQLite file contains the signing key, password hashes and fictional HR records. Keep it private. Use a persistent volume and HTTPS for a hosted installation.

## Feature checklist
- Animated entry page, navigation transitions, reduced-motion support, loading state, toast feedback and responsive layout.
- Dashboard with leave balance, demo month-end payday, announcements, holidays and personal milestones.
- Profile with masked identifiers, contact information and HR-reviewed change requests.
- Leave balances, half-day requests, optional PDF attachments, review, cancellation and policy download. The demo counts calendar days and reserves pending leave.
- Calendar with month, week and agenda views, meetings, holidays, personal events and approved team absences.
- Fictional INR payslips for September–November 2026, statement PDFs, compensation summary, net pay chart, tax worksheet, declarations and reimbursement requests.
- IST time clock, attendance calendar, manual timesheets, remote-work and regularization requests. Managers review request records. Approved regularizations do not rewrite clock punches.
- Searchable staff directory, reporting lines, expandable org tree, team approval queue and attendance counts.
- Goal completion, feedback, review history, medical coverage, dependent registration, benefit enrollment, assigned learning and completion certificate.
- Helpdesk tickets, printable demo documents, request statuses and account menu.
- HR department edits, leave allowance configuration, mock payroll summary and sensitive-view audit history.
- JWT cookies, bcrypt password hashing, same-origin POST checks, persisted login-attempt limits per email, Zod validation and server-side ownership checks. Directory cards expose business contact information. Colleagues can see approved absence dates without the reason.

## Test and capture
Run `npm test` for date and role-rule tests and `npm run build` for compilation. To exercise approvals, sign in as the employee, submit leave, then use a separate browser profile for the manager. Approve the request, refresh the employee view and check the calendar. HR can approve edits submitted under My Profile.

For screenshots, use browser developer tools to capture the login page, employee dashboard, monthly calendar and manager queue at desktop and mobile widths. Keep the demo footer visible in shared screenshots.

The PDFs, benefits, leave entitlements, payroll figures and employment records are illustrative. Password-support links provide local help. The portal has no corporate SSO, email delivery or live payroll integration.

Demo project with fictional data. Not affiliated with Micron Technology, Inc.
