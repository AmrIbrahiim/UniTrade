<h1 align="center">🎓 UniTrade — Campus Marketplace</h1>

<p align="center">
  Buy, sell, and trade your stuff with fellow students — all in one place.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-blue?logo=react&logoColor=61DAFB" alt="React 19"/>
  <img src="https://img.shields.io/badge/Express-5-lightgrey?logo=express&logoColor=000000" alt="Express 5"/>
  <img src="https://img.shields.io/badge/MongoDB-Mongoose-green?logo=mongodb&logoColor=white" alt="MongoDB Mongoose"/>
  <img src="https://img.shields.io/badge/Node.js-18+-critical?logo=node.js&logoColor=white" alt="Node.js"/>
  <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"/>
  <img src="https://img.shields.io/github/contributors/AmrIbrahiim/UniTrade?color=orange" alt="Contributors"/>
  <img src="https://img.shields.io/github/last-commit/AmrIbrahiim/UniTrade?color=brightgreen" alt="Last Commit"/>
</p>

---

## 📖 What is UniTrade?

**UniTrade** is a full-stack, student-focused marketplace where university students can list items for sale, browse listings, purchase items, and manage their own profiles — complete with secure authentication.

Whether you're offloading last semester's textbooks, selling a mini-fridge, or hunting for a cheap laptop, UniTrade connects buyers and sellers right on campus.

## ✨ Features

| Area | Feature |
|------|---------|
| 🔐 **Auth** | Register, Login, Logout, Profile management (JWT + bcrypt) |
| 🛒 **Marketplace** | Manage listings, reserve items, track order history as buyer or seller, and use privacy-scoped WhatsApp contacts |
| 🖼️ **Media** | Image upload support for listings |
| 👤 **Profile** | Personal profile page with user details |
| 🔒 **Security** | Protected routes, password hashing, CORS enabled |
| 📱 **Responsive** | Mobile-friendly React frontend |

Orders are stored in MongoDB's `orders` collection when a student reserves an item. Each order keeps the item details, buyer and seller names/emails, its status, and creation time.

## 🚀 Run This

<p align="center">
  <a href="https://github.com/AmrIbrahiim/UniTrade/archive/refs/heads/main.zip">
    <img src="https://img.shields.io/badge/⬇️_Download_ZIP-black?style=for-the-badge&logo=github" alt="Download ZIP"/>
  </a>
  <a href="https://github.com/AmrIbrahiim/UniTrade/fork">
    <img src="https://img.shields.io/badge/🍴_Fork-black?style=for-the-badge&logo=github" alt="Fork Repo"/>
  </a>
  <a href="https://github.com/AmrIbrahiim/UniTrade">
    <img src="https://img.shields.io/badge/⭐_Star-black?style=for-the-badge&logo=github" alt="Star Repo"/>
  </a>
</p>

<details open>
<summary><b>💻 One command to get it running</b></summary>

```bash
# 1. Clone the repo
git clone https://github.com/AmrIbrahiim/UniTrade.git
cd UniTrade

# 2. Backend
cd backend
npm install
cp .env.example .env   # then set MONGODB_URI (or MONGO_URI) and JWT_SECRET
npm run dev            # backend on http://localhost:5000

# 3. Frontend (new terminal)
cd ../my-app
npm install
npm start              # frontend on http://localhost:3000
```
</details>

<details>
<summary><b>🔐 Need a .env?</b></summary>

Create `backend/.env` with:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=
```

Generate a unique random secret and paste it into `JWT_SECRET` before starting the backend:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The backend requires `JWT_SECRET` to be at least 32 bytes and will not start without it. Keep the same secret across restarts and backend instances; changing it invalidates existing tokens. Never commit your `.env` file.

The backend accepts `MONGODB_URI` or `MONGO_URI` for the database connection. Prefer `MONGODB_URI` for new deployments.
</details>

---

## 🛠️ Tech Stack

**Frontend** (`my-app/`)
- React 19
- React Router / React Scripts (CRA)
- JavaScript (JSX)
- CSS

**Backend** (`backend/`)
- Node.js + Express 5
- MongoDB + Mongoose (ODM)
- bcryptjs (password hashing)
- dotenv (environment config)
- CORS
- nodemon (dev)

## 📁 Project Structure

```
UniTrade/
├── backend/                 # Express + MongoDB API
│   ├── controllers/         # Route controllers
│   ├── models/              # Mongoose models (User, Listing, Review)
│   ├── routes/              # API route definitions
│   ├── middleware/          # Auth & error middleware
│   ├── server.js            # Entry point
│   ├── .env.example         # Environment variables template
│   └── package.json
├── my-app/                  # React frontend
│   ├── public/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── features/        # Feature-based pages (cart, listings, profile, auth)
│   │   ├── context/         # React context (UserContext)
│   │   └── App.js
│   └── package.json
├── .gitignore
└── README.md
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+)
- MongoDB (local or Atlas)
- npm or yarn

### 1️⃣ Clone the repo

```bash
git clone https://github.com/AmrIbrahiim/UniTrade.git
cd UniTrade
```

### 2️⃣ Backend setup

```bash
cd backend
npm install
```

Create a `.env` file (copy from `.env.example`):

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=
```

Generate a unique secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` and set it in `.env`. The backend refuses to start if the value is missing or shorter than 32 bytes.

Start the dev server:

```bash
npm run dev      # nodemon
# or
node server.js   # plain node
```

Backend runs on: `http://localhost:5000`

### 3️⃣ Frontend setup

```bash
cd ../my-app
npm install
npm start        # React dev server
```

Frontend runs on: `http://localhost:3000`

## 🚀 Production deployment

1. **Secure MongoDB Atlas:** Rotate any database credentials that have been exposed, then create or update the database user and copy the new connection string. Configure Atlas Network Access to allow the Render service's outbound IP addresses; avoid opening access to `0.0.0.0/0` when possible.
2. **Deploy the backend to Render:** In Render, create a Blueprint from this repository and use the included `render.yaml`. Enter the new Atlas connection string when prompted for `MONGODB_URI`; the Blueprint generates `JWT_SECRET`. The API health check is `/api/items`.
3. **Deploy the frontend to Vercel:** Import the same repository as a separate project. Set the root directory to `my-app`, the build command to `npm run build`, and the output directory to `build`. Set `REACT_APP_API_URL` to the Render service URL (for example, `https://unitrade-api.onrender.com`) and deploy.
4. Confirm the Vercel site can load items and create an account. If the frontend was deployed before setting `REACT_APP_API_URL`, redeploy because Create React App embeds this variable during the build.

### 4️⃣ Seed demo users (optional)

```bash
cd backend
node data/demoUsers.js   # if you want sample accounts
```

## 🔌 API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/users/register` | Register a new user | No |
| POST | `/api/users/login` | Login & get token | No |
| GET | `/api/users/profile` | Get user profile | Yes |
| GET | `/api/listings` | List all items | No |
| POST | `/api/listings` | Create a listing | Yes |
| PUT | `/api/listings/:id` | Update a listing | Yes |
| DELETE | `/api/listings/:id` | Delete a listing | Yes |

*(Routes may vary slightly — check `backend/routes/` for exact paths.)*

### Order history

`GET /api/orders/mine` requires a bearer token and returns the signed-in user's reservations as buyer or seller, newest first. Each record includes the item snapshot, other party's contact name/email, and its `pending`, `completed`, `cancelled`, or `declined` status.

## 🧪 Testing

```bash
# Backend (if tests added)
cd backend && npm test

# Frontend
cd my-app && npm test
```

## 🤝 Contributing

Contributions are welcome!  
1. Fork the repo
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 👥 Contributors

<table>
  <tr>
    <td align="center"><a href="https://github.com/yahya517"><img src="https://github.com/yahya517.png" width="80" height="80" alt="Yahya Nageh"/><br/><sub><b>Yahya Nageh</b></sub></a></td>
    <td align="center"><a href="https://github.com/youssef0-0"><img src="https://github.com/youssef0-0.png" width="80" height="80" alt="Yousef Ehab"/><br/><sub><b>Yousef Ehab</b></sub></a></td>
    <td align="center"><a href="https://github.com/mohamedmashhout116"><img src="https://github.com/mohamedmashhout116.png" width="80" height="80" alt="Mohamed Mashhout"/><br/><sub><b>Mohamed Mashhout</b></sub></a></td>
    <td align="center"><a href="https://github.com/MohammedAshraf24"><img src="https://github.com/MohammedAshraf24.png" width="80" height="80" alt="Mohammed Ashraf"/><br/><sub><b>Mohammed Ashraf</b></sub></a></td>
    <td align="center"><a href="https://github.com/ahmedazzam3575-hub"><img src="https://github.com/ahmedazzam3575-hub.png" width="80" height="80" alt="Ahmed Azzam"/><br/><sub><b>Ahmed Azzam</b></sub></a></td>
  </tr>
</table>



---


<p align="center">
  🎓 UniTrade — Trade smart. Trade local. Trade campus.
</p>
