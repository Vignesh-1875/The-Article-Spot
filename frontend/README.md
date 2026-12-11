# The Article Spot

## Run
Open a terminal in this `frontend` folder:
```bash
npm install
npm run dev
```
Open the Vite URL, normally http://localhost:5173. Run the backend separately on port 5000.

Copy `.env.example` to `.env` if the backend URL differs from `http://localhost:5000`.

The author workspace includes a Markdown editor with formatting tools, preview, image uploads, code syntax highlighting, draft saving, scheduled publishing, and publication controls. Authors can submit articles for review or publish them directly.

Use the theme toggle in the header or on the sign-in and registration pages to switch between light and dark mode. The site follows your system theme by default and remembers a manual choice in this browser.

## Workspaces
- `/dashboard` — reading and writing overview
- `/dashboard/profile` — profile and account management
- `/dashboard/recommendations` — choose interests and browse personalized recommendations
- `/dashboard/saved` and `/dashboard/history` — manage reading lists and progress
- `/dashboard/articles` — author article management
- `/dashboard/admin` — administrator account and category management
- `/admin` — editorial review desk

The dashboard uses authenticated backend APIs for profile and preference management, articles, bookmarks, reading history, notifications, recommendations, comments, and administrator tools. Configure MongoDB and JWT credentials in `backend/.env`; see [../MONGODB.md](../MONGODB.md).

Never put `JWT_SECRET` in frontend code. The backend enforces account roles and article ownership.
