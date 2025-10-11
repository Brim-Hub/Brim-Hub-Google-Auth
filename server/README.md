🚀 Express Authentication Server with Google OAuth & Session Management

This is a modern Node.js backend server built with Express, MongoDB, and Passport.js. It supports local email/password login and Google OAuth 2.0, session management, and real-time features with Socket.IO. Built for scalability, security, and maintainability.

✅ Features

🔒 User registration & login with bcrypt password hashing

🧑‍💻 Google OAuth 2.0 authentication with Passport

🗂️ Session storage in MongoDB using connect-mongo

🚦 Rate limiting to prevent abuse (auth & general)

🛡️ Security best practices with Helmet, HPP, CORS, compression

🧪 Environment variable validation with Joi

🧼 Request sanitization and input validation (xss-ready)

🧾 Structured logging with Winston

🧠 Centralized error handling with helpful messages

🆔 Unique request ID tracing for log correlation

🔌 Socket.IO setup for real-time communication

🧹 Graceful shutdown on server termination

📁 Project Folder Structure
project-root/
├── config/               # Environment, DB, Passport, Logger
│   ├── db.js
│   ├── logger.js
│   ├── passport.js
│   └── validateEnv.js
├── controllers/          # Optional - for controller logic
│   └── authController.js
├── middleware/           # All Express middlewares
│   ├── asyncHandler.js
│   ├── errorHandler.js
│   ├── rateLimiters.js
│   └── requestId.js
├── models/               # Mongoose schemas
│   └── UserModel.js
├── routes/               # Route handlers
│   ├── authRoutes.js
│   └── userRoutes.js
├── services/             # Passport strategy logic
│   └── passportStrategies.js
├── sockets/              # Socket.IO setup
│   └── socket.js
├── .env                  # Environment variables
├── app.js                # Express app setup
├── server.js             # Main entry point
└── package.json

⚙️ Prerequisites

Node.js v14 or later

MongoDB (local or cloud)

Google OAuth 2.0 credentials

Git (to clone the repo)

🚀 Getting Started
1. Clone the Repository
git clone <your-repo-url>
cd <your-project-folder>

2. Create .env File

Add a .env file in the root directory with:

PORT=4000
CLIENT_URL=http://localhost:3000
MONGO_URI=mongodb://localhost:27017/yourdbname
SESSION_SECRET=supersecretkeysupersecretkeysupersecretkey
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
NODE_ENV=development


🔑 Make sure SESSION_SECRET is at least 32 characters long.

3. Install Dependencies
npm install

4. Run the Server
npm start

🌐 API Endpoints
Method	Endpoint	Description
POST	/auth/register	Register with email/password
POST	/auth/login	Login with email/password
POST	/auth/logout	Logout and destroy session
GET	/auth/me	Get current user session
GET	/auth/google	Redirect to Google login
GET	/auth/google/callback	Google OAuth callback
GET	/api/users	Get all users (dev/test only)
🧠 Tech Stack

Express.js – Web framework

MongoDB & Mongoose – Database

Passport.js – Authentication

Socket.IO – Real-time events

Winston – Logging

Joi – Env validation

Helmet, CORS, HPP – Security

express-session & connect-mongo – Session handling

🔌 Real-time Support (Socket.IO)

Basic Socket.IO integration is available. Clients can connect and listen for events:

const socket = io("http://localhost:4000");


You can expand this for chat, notifications, etc.

🧹 Graceful Shutdown

The server listens to SIGINT and SIGTERM signals to:

Close the HTTP server

Disconnect MongoDB (handled inside Mongoose)

Exit the process cleanly

✅ Status

This backend is fully working and production-ready with:

Session-based Google & Local auth

Modular and clean structure

Logging and request tracing

Ready for frontend integration (React, Vue, etc.)

📦 Future Improvements (Optional Ideas)

✅ Email verification or 2FA

✅ Dockerize the service

✅ Swagger API documentation

✅ JWT fallback option (token-based auth)

✅ Redis session store for distributed scaling

✅ CI/CD with GitHub Actions