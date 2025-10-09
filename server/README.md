# Express Authentication Server with Google OAuth & Session Management

This is a Node.js backend server built with Express, MongoDB, and Passport.js for local and Google OAuth 2.0 authentication. It supports secure session management, input validation, and realtime features with Socket.IO.

---

## ✅ Features

- User registration & login with email/password (bcrypt hashed)
- Google OAuth 2.0 authentication
- Session storage in MongoDB
- Rate limiting to prevent abuse
- Input validation & sanitization using `express-validator`, `xss`, and `Joi`
- Security middleware: Helmet, CORS, HPP, compression
- Unique request ID tracing for debugging
- Structured logging with Winston
- Graceful shutdown on termination signals
- Basic Socket.IO setup for realtime connections

---

## ⚙️ Prerequisites

- Node.js (v14+ recommended)
- MongoDB (local or remote)
- Google OAuth 2.0 credentials (Client ID & Secret)
- Git installed

---

## 🚀 Clone & Setup

1. **Clone the repository and navigate inside:**

   ```bash
   git clone <repo-url>
   cd <backend-folder>
````

2. **Create a `.env` file** in the root directory with the following:

   ```env
   PORT=4000
   CLIENT_URL=http://localhost:3000
   MONGO_URI=mongodb://localhost:27017/yourdb
   SESSION_SECRET=your_long_secure_secret_key   # Minimum 32 characters
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   NODE_ENV=development                         # Or "production"
   SERVER_BASE_URL=http://localhost:4000        # Optional
   ```

3. **Install dependencies and run the server:**

   ```bash
   npm install
   npm start
   ```

---

## 📡 The server will run at:

```
http://localhost:4000
```

(or your configured `PORT` in the `.env` file)

---

## ✅ Looks Good Now!

You can now copy and paste this version into your `README.md` — it's clear, working, and well-formatted for GitHub or any markdown viewer.

Want help adding a section on API routes, Docker setup, or frontend instructions? Just say the word.
