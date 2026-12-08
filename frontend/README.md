# Knowledge Hub Frontend

## Run
Open a terminal in this `frontend` folder:
```bash
npm install
npm run dev
```
Open the Vite URL, normally http://localhost:5173. Run the backend separately on port 5000.

Copy `.env.example` to `.env` if the backend URL differs from `http://localhost:5000`.

## Backend routes expected
- POST /api/auth/register
- POST /api/auth/login
- POST /api/articles
- GET /api/articles/my
- GET /api/articles/pending
- PATCH /api/articles/:id/approve
- PATCH /api/articles/:id/reject
- GET /api/published

Login response should include a JWT (`token`, `accessToken`, or `jwt`) and user role (`ADMIN` or `CONTRIBUTOR`). See `normalizeLoginResponse` in `src/context/AuthContext.jsx` if your response differs.

Never put JWT_SECRET in frontend code. Backend must enforce all roles and approval rules.
