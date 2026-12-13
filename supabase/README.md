# PETECH SOLUTIONS Job Portal

The job portal is a separate feature of the PETECH SOLUTIONS website.

## Pages
- `jobs.html`: public vacancies page
- `admin.html`: administrator sign-in and dashboard

## Backend
- Supabase project: `petech-jobs-portal`
- Public jobs are readable only when status is active, verification is verified, and the closing date has not passed in Africa/Nairobi.
- New/manual and collected adverts enter pending review; an administrator must verify the original advert before publishing.
- Daily expiry is scheduled for 00:05 Africa/Nairobi.
- The `collect-job-feeds` Edge Function imports supported RSS/JSON feed items into pending review. It skips items without a clear closing date.
- Daily feed collection is scheduled for 00:20 Africa/Nairobi.
- Recruitment feeds must be added by an administrator and should be official, permitted sources. No sources are preloaded or presented as verified.

## Administrator bootstrap
1. Deploy the site and open `admin.html`.
2. Sign in once using the intended administrator email. The email sign-in link creates the Auth account if email sign-up is enabled.
3. In the Supabase SQL editor, identify the new Auth user:
   `select id, email from auth.users where email = 'YOUR_ADMIN_EMAIL';`
4. Insert that user into `public.admin_users` using the returned UUID and same email:
   `insert into public.admin_users (user_id,email) values ('AUTH-USER-UUID','YOUR_ADMIN_EMAIL');`
5. Sign out and sign in again. The administrator can then manage adverts and collection sources.

Never expose the Supabase service-role key in website code. The browser uses only the publishable key.
