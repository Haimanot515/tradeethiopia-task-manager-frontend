# TradeETHIOPIA TASK MANAGER (frontend)

Next.js client for https://github.com/Haimanot515/tradeethiopia-task-manager-backend

## Run
    cp .env.example .env.local
    npm install
    npm run dev      # http://localhost:3000
    npm test

## Deploy (Vercel)
1. Import this repository and set `NEXT_PUBLIC_API_URL`.
2. In Render, add the Vercel URL to `FRONTEND_URL` (comma-separated, no trailing slash).

## Backend notes
MongoDB Atlas, email through Brevo, server-side reminder scheduler.
Set `REMINDER_INTERVAL_SECONDS` to a small value (for example 10) to demonstrate reminders.
All dates use Africa/Addis_Ababa (UTC+3).

## Known limitations
- The refresh token is stored in localStorage, which is exposed to XSS.
- Subtasks are added after a task is created.
- Only the time zone utility has a frontend test.

## Screenshots
Add before submitting.
# tradeethiopia-task-manager-frontend
