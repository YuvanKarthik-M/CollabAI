# CollabAI

A full-stack **Student Teams & Event Collaboration Platform** built with React, Vite, Tailwind CSS, Node.js, Express, MongoDB, and Socket.IO.

Students can browse teams and events, get **skills-based team matching**, invite teammates, and coordinate in real-time team chat. Organisations can publish hackathons and manage registered teams, and Admins oversee the platform.

---

## Features

- **Public Home Page**
  - Browse all teams (recruiting and closed) and active events before logging in.
  - View team and event details without exposing private emails or skill match scores.
  - Prompts visitors to log in or sign up to join teams, register for events, or publish events.
- **Role-Based Dashboards (`student`, `organisation`, `admin`)**
  - **Students:** Create/edit teams, toggle recruitment status, send/respond to invitations, handle join requests, leave teams, remove members (leader only), register teams for official events, and chat in real time.
  - **Organisations:** Publish, edit, and delete hackathons/events, configure mode/format/max team size/eligibility, and inspect registered teams and member rosters.
  - **Admins:** Platform stats, search, moderation/removal of teams, organisations, and events, plus event suspend/activate controls.
- **Skills-Based Matching**
  - Alphabetical multi-select skill dropdown with live filtering and custom skill entry.
  - Matches students and teams using **skills only**: `matchedSkills / requiredSkills × 100`.
  - Match score badges and progress bars on Discover Teams, Invite Candidates (sorted best match first), and Member Request modals.
- **Real-Time Team Chat**
  - Powered by Socket.IO with persistent MongoDB message history and member-only access.
  - Auto-scroll stays scoped inside the chat panel without scrolling the whole page.

---

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, React Router, Axios, Lucide Icons, Socket.IO Client
- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT, bcryptjs, Socket.IO, CORS, dotenv

---

## Project Structure

```text
CollabAI/
├── backend/
│   ├── controllers/      # auth, user, team, event, admin controllers
│   ├── middleware/       # JWT auth & role authorization
│   ├── models/           # User, Team, Event, Message schemas
│   ├── routes/           # Express API routes
│   ├── utils/            # adminCheck helper
│   ├── .env.example
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/   # PublicHome, Auth, Team, TeamDetails, TeamChat,
    │   │                 # OrganisationDashboard, AdminDashboard, Profile,
    │   │                 # SkillSelect, ui (shared primitives)
    │   ├── services/     # api.js (centralized Axios & Socket URLs)
    │   └── App.jsx
    └── .env.example
```

---

## Getting Started (Local Setup)

### Prerequisites
- Node.js 18+
- MongoDB (local instance or MongoDB Atlas connection string)

### 1. Clone the repository
```bash
git clone https://github.com/<your-username>/CollabAI.git
cd CollabAI
```

### 2. Configure & start the Backend
```bash
cd backend
npm install
cp .env.example .env
```
Update `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/collabAI
JWT_SECRET=your_secret_key
ADMIN_EMAILS=admin@example.com
CLIENT_URL=http://localhost:5173
```
Run in development or production:
```bash
npm run dev    # with nodemon
# or
npm start      # node server.js
```

### 3. Configure & start the Frontend
In a separate terminal:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
The app runs at `http://localhost:5173`.

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Description |
|---|---|
| `PORT` | Server port (default: `5000`) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key used to sign JWT tokens |
| `ADMIN_EMAILS` | Comma-separated email(s) automatically granted `admin` role |
| `CLIENT_URL` | Comma-separated allowed CORS origins for Express and Socket.IO |

### Frontend (`frontend/.env`)
| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL (e.g. `https://your-backend.onrender.com/api`) |
| `VITE_SOCKET_URL` | *(Optional)* Socket.IO server URL (defaults to `VITE_API_URL` without `/api`) |

---

## Deployment Notes

- **Backend (Render Web Service):**
  - Root Directory: `backend`
  - Build Command: `npm install`
  - Start Command: `npm start`
  - Set `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAILS`, and `CLIENT_URL` (your deployed frontend URL).
- **Frontend (Vercel / Netlify / Render Static Site):**
  - Root Directory: `frontend`
  - Build Command: `npm run build`
  - Output Directory: `dist`
  - Set `VITE_API_URL` to your deployed backend URL ending in `/api`.
  - Add a SPA rewrite rule (`/* → /index.html`) so refreshing nested routes like `/teams/:id` or `/login` works properly.

---

## License

ISC
