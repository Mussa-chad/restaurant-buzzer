# Over Easy – Restaurant Buzzer

React + Vite front end, Supabase (database, staff login, live updates), Vercel hosting.

- `/`      guest page: join the line, live ticket, "table ready" buzz
- `/host`  staff page (login required): live line, Notify, Seated, No-show, walk-ins

## Run locally
```bash
cp .env.example .env
npm install
npm run dev
```

## Staff accounts
1. Supabase dashboard → Authentication → Users → Add user (email + password).
2. Turn off public sign-ups: Authentication → Sign In / Providers → disable "Allow new users to sign up".
3. Add that user to the staff table (SQL editor):
   `insert into staff select id from auth.users where email = 'you@example.com';`

## Deploy
Push to GitHub, import the repo in Vercel, add the two `VITE_` variables from `.env.example`.
