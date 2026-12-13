# PETECH SOLUTIONS Job Portal

The job portal is a separate feature of the PETECH SOLUTIONS website.

## Pages
- `jobs.html`: public vacancies page
- `admin.html`: private administrator sign-in and dashboard

## Backend
- Supabase project: `petech-jobs-portal`
- Public jobs are readable only when status is active, verification is verified, and the closing date has not passed in Africa/Nairobi.
- New/manual and collected adverts enter the pending state and must be reviewed before publication.
- Daily expiry is scheduled for 00:05 Africa/Nairobi.
- The `collect-job-feeds` Edge Function imports supported RSS/JSON feed items into pending review. It intentionally skips items where it cannot identify a closing date.

## Administrator bootstrap
1. Sign in once from `admin.html` using the intended administrator email.
2. In the Supabase SQL editor, identify the newly created Auth user by email:
   `select id, email from auth.users where email = 'YOUR_ADMIN_EMAIL';`
3. Insert that user into `public.admin_users` using the returned UUID and the same email.
4. The administrator can then review, approve, reject, withdraw, and manage feed sources.

Never expose the Supabase service-role key in website code. The browser uses only the publishable key.
