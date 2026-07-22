# AETHER Smart Stadium & Tournament Operations Command Center (Full-Stack)

A professional full-stack web application containing real-time IoT facility simulators, tournament controllers, ticket QR booking/scanners, AI neural-net detections, and analytical reports.

---

## 🛠️ Technology Stack

* **Frontend**: React.js (built with Vite), Tailwind HSL variables styling, Chart.js.
* **Backend**: Node.js + Express REST API.
* **Database & Auth**: Supabase (Postgres tables, schema migrations, and Anon JWT Key API connections).
* **Charts**: Native Chart.js line graphs.
* **Deployment Setup**: Configurations for Vercel (Frontend redirect rules) and Render (Backend web service port binds).

---

## 📁 Workspace Directory Structure

```
e:\prompt wars/
├── backend/
│   ├── package.json         # Node API configurations
│   └── server.js            # Express server handling Supabase DB queries and CSV exports
├── frontend/
│   ├── package.json         # React client configurations
│   ├── vercel.json          # Vercel SPA routing redirects
│   └── src/
│       ├── App.jsx          # React app container with state-driven hooks and canvas overlays
│       ├── index.css        # Premium dark glassmorphism stylesheet variables
│       └── main.jsx         # React mounting entry point
└── package.json             # Root workspace manager scripts
```

---

## 🚀 Running locally

### 1. Fast Workspace Setup
Run the script to download dependencies for both frontend and backend directories:
```bash
npm run install-all
```

### 2. Launch Local Servers
Run the script to launch both the Express backend (`http://localhost:5000`) and the Vite React frontend (`http://localhost:5173`):
```bash
npm run start-backend
# in another shell:
npm run start-frontend
```

---

## 🌎 Cloud Deployment Instructions

### 1. Frontend: Vercel Setup
1. Push the `frontend/` subdirectory to a Git repository (GitHub/GitLab).
2. Create a new project in **Vercel** and select the `frontend/` directory as the root.
3. Configure the build settings (Framework: Vite).
4. Deploy. The `vercel.json` will automatically configure SPA routing fallback.

### 2. Backend: Render Setup
1. Create a new Web Service in **Render** and link your Git repository.
2. Select the `backend/` directory as the root.
3. Set the build command to `npm install` and start command to `npm start`.
4. Configure Environment variables:
   - `PORT`: `5000`
   - `JWT_SECRET`: `your_jwt_secret_phrase`
5. Deploy.
