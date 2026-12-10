# TradeEthiopia Task Manager (Frontend)

Web app for managing tasks, subtasks, categories and deadlines, with reminders, a kanban board, a calendar, a dashboard and a full account activity log.

- **Live site:** https://tradeethiopia-task-manager-frontend.vercel.app
- **Backend API:** https://tradeethiopia-task-manager-backend.onrender.com (NestJS, see the [backend repository](https://github.com/Haimanot515/tradeethiopia-task-manager-backend))

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router) |
| UI library | React |
| Language | JavaScript (ES modules) |
| Styling | Plain CSS with CSS variables: `globals.css`, `landing.css`, `app.css`, `responsive.css`, `landing.responsive.css` |
| Theming | 14 colour themes (light, dark, midnight, ocean, forest, violet, crimson, sunset, slate, sky, lavender, rose, sand, aqua), saved in `localStorage` |
| Fonts | Figtree and Bricolage Grotesque |
| Data fetching | Small `fetch` client (`lib/api`) and a `useApi` hook (`lib/useApi`) with automatic token refresh |
| Authentication | Email and password with a one-time code (OTP), JWT access and refresh tokens |
| Drag and drop | Native HTML5 drag and drop (kanban board) |
| Dates and time | Built-in `Intl` and `toLocaleString`, all times shown in `Africa/Addis_Ababa` |
| Hosting | Vercel (auto-deploys from `main`) |
| Backend | NestJS, MongoDB Atlas, hosted on Render |

## What is built

### Account and security
- Landing page with sign in and register dialog (`AuthModal`)
- Registration with an emailed verification code
- Login with an emailed one-time code
- Change password with a code, log out, log out of every device (`/security`)

### Tasks
- Create, edit, complete and delete tasks (`/tasks`, `/tasks/[id]`)
- Title, description, priority, status, deadline, category
- Recurring tasks (daily or weekly) and custom reminder time
- Search, filter, sort and pagination
- **Subtasks** with their own deadline and reminder, shown inside each task and in the new-task form

### Views
- **Dashboard:** totals, status counts, overdue tasks and completion progress
- **Board:** kanban columns (pending, in progress, completed) with drag and drop
- **Calendar:** monthly view with the tasks of every day, plus day, week and year views from the API

### Organisation
- **Categories:** create, rename and delete; tasks become uncategorised when their category is deleted
- **Notifications:** bell with unread count, mark read or unread, delete read notifications

### Recent activity
- Every action on the account with date, time, device and IP address
- Filters in a three-dot menu: search, event, type, result, severity, date range, order, hide background events
- Summary cards, expandable details with what changed, and CSV export (up to 5000 rows)

### Profile and preferences
- Edit display name and turn deadline reminder emails on or off (`/profile`)
- Choose a colour theme (`/preferences`)

### Responsive design
- Works on phones, tablets and desktops (`responsive.css`, `landing.responsive.css`)

## Project structure

```text
app/
  page.js                 landing page
  AuthModal.js            sign in and register dialog
  layout.js               root layout
  globals.css             base styles
  landing.css             landing page styles
  login/page.js           login page
  (app)/                  signed-in area (shared sidebar and top bar)
    layout.js
    app.css, responsive.css
    dashboard/  tasks/  tasks/[id]/  board/  calendar/
    categories/  notifications/  activity/
    profile/  preferences/  security/
lib/
  api.js                  fetch client, session and token refresh
  useApi.js               data hook
  time.js                 date helpers
```

## Getting started

```bash
npm install
cp .env.example .env.local     # if present; otherwise create .env.local
npm run dev                    # http://localhost:3000
```

Environment variable:

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Base URL of the backend API (for example `http://localhost:5000` locally) |

Scripts:

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create the production build |
| `npm start` | Run the production build |

## Deployment

Every push to `main` is built and deployed by Vercel. Run `npm run build` locally first to catch errors before pushing.

<details>
<summary>Full dependency list</summary>

**Runtime**

- `next` ^15.5.9
- `react` ^19.2.3
- `react-dom` ^19.2.3

**Development**



</details>
