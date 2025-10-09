require('dotenv').config({ path: '../.env' });  // loads .env in server root

const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const MongoStore = require('connect-mongo');
const bcrypt = require('bcryptjs');
const morgan = require('morgan');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const hpp = require('hpp');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const xss = require('xss');
const util = require('util');
const Joi = require('joi');
const winston = require('winston');
const http = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');  // for request IDs

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    credentials: true,
  },
});

// Validate environment
const envSchema = Joi.object({
  PORT: Joi.number().default(4000),
  CLIENT_URL: Joi.string().uri().required(),
  MONGO_URI: Joi.string().required(),
  SESSION_SECRET: Joi.string().min(32).required(),
  GOOGLE_CLIENT_ID: Joi.string().required(),
  GOOGLE_CLIENT_SECRET: Joi.string().required(),
  NODE_ENV: Joi.string().valid('development', 'production').default('development'),
}).unknown();

const { value: env, error: envError } = envSchema.validate(process.env);
if (envError) {
  console.error('❌ Invalid .env config:', envError.message);
  process.exit(1);
}

// Logger setup
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console()],
});

// Middleware: assign unique request IDs for tracing
app.use((req, res, next) => {
  req.id = uuidv4();
  res.setHeader('X-Request-Id', req.id);
  next();
});

// Connect to DB
mongoose.connect(env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => logger.info('✅ MongoDB connected'))
  .catch(err => {
    logger.error('❌ MongoDB error', err);
    process.exit(1);
  });

// Middleware
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));

// Helmet with CSP tuning (adjust CSP as per your client needs)
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://apis.google.com"], // for Google OAuth scripts
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", env.CLIENT_URL],
      frameSrc: ["'self'", "https://accounts.google.com"],
    },
  },
}));

app.use(compression());
app.use(cookieParser());
app.use(hpp());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// General rate limiter
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  handler: (req, res) => res.status(429).json({ message: 'Too many requests, please try again later.' }),
});
app.use(generalLimiter);

// More strict rate limiter for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  handler: (req, res) => res.status(429).json({ message: 'Too many auth attempts, please try again later.' }),
});

app.set('trust proxy', 1);

app.use(session({
  secret: env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: env.MONGO_URI }),
  cookie: {
    secure: env.NODE_ENV === 'production',  // secure cookies in prod
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000,
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
  },
}));

// Passport setup
const User = require('./models/UserModel');

passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err);
  }
});

passport.use(new LocalStrategy({ usernameField: 'email' }, async (email, password, done) => {
  try {
    const user = await User.findOne({ email });
    if (!user) return done(null, false, { message: 'No user found' });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return done(null, false, { message: 'Incorrect password' });
    return done(null, user);
  } catch (err) {
    return done(err);
  }
}));

passport.use(new GoogleStrategy({
  clientID: env.GOOGLE_CLIENT_ID,
  clientSecret: env.GOOGLE_CLIENT_SECRET,
  callbackURL: `${process.env.SERVER_BASE_URL || `http://localhost:${env.PORT}`}/auth/google/callback`,
  passReqToCallback: false,
}, async (accessToken, refreshToken, profile, done) => {
  try {
    let user = await User.findOne({ googleId: profile.id });
    if (!user) {
      const email = profile.emails?.[0]?.value;
      if (email) user = await User.findOne({ email });
    }
    if (user) {
      if (!user.googleId) {
        user.googleId = profile.id;
        await user.save();
      }
      return done(null, user);
    }
    const newUser = await User.create({
      googleId: profile.id,
      name: profile.displayName,
      email: profile.emails?.[0]?.value,
    });
    return done(null, newUser);
  } catch (err) {
    return done(err);
  }
}));

app.use(passport.initialize());
app.use(passport.session());

// Async handler helper
const asyncHandler = fn => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Auth middleware
const ensureAuth = (req, res, next) => {
  if (req.isAuthenticated()) return next();
  return res.status(401).json({ message: 'Unauthorized' });
};

// Routes

// Register with stricter rate limiting
app.post('/auth/register', authLimiter, [
  body('name').notEmpty().escape(),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
], asyncHandler(async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { name, email, password } = req.body;
  const existing = await User.findOne({ email });
  if (existing) return res.status(409).json({ message: 'Email already registered' });

  const hashed = await bcrypt.hash(password, 12);
  const user = await User.create({ name: xss(name), email, password: hashed });

  const loginAsync = util.promisify(req.login.bind(req));
  await loginAsync(user);

  res.json({ message: 'Registered', user });
}));

// Login with stricter rate limiting
app.post('/auth/login', authLimiter, [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], (req, res, next) => {
  passport.authenticate('local', async (err, user, info) => {
    if (err) return next(err);
    if (!user) return res.status(401).json({ message: info.message });
    try {
      const loginAsync = util.promisify(req.login.bind(req));
      await loginAsync(user);
      res.json({ message: 'Logged in', user });
    } catch (loginErr) {
      next(loginErr);
    }
  })(req, res, next);
});

// Logout
app.post('/auth/logout', (req, res, next) => {
  req.logout(err => {
    if (err) return next(err);
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.json({ message: 'Logged out' });
    });
  });
});

// Current user
app.get('/auth/me', ensureAuth, (req, res) => {
  res.json({ user: req.user });
});

// Example route using asyncHandler
app.get('/api/users', asyncHandler(async (req, res) => {
  const users = await User.find();
  res.json(users);
}));

// Google OAuth routes
app.get('/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

app.get('/auth/google/callback',
  passport.authenticate('google', {
    failureRedirect: `${env.CLIENT_URL}/login`,
    session: true,
  }),
  (req, res) => {
    res.redirect(`${env.CLIENT_URL}/dashboard`);
  }
);

// Error handler
app.use((err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  const isOperational = err.isOperational || statusCode < 500;

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map(e => e.message).join(', ');
  }

  // Mongoose duplicate key error
  if (err.code && err.code === 11000) {
    statusCode = 409;
    const dupKey = Object.keys(err.keyValue)[0];
    message = `Duplicate value for "${dupKey}": "${err.keyValue[dupKey]}"`;
  }

  // Joi validation errors
  if (err.isJoi) {
    statusCode = 400;
    message = err.details.map(d => d.message).join(', ');
  }

  // JWT errors (if applicable)
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }

  // Log error with request id for tracing
  logger.error({
    message: err.message,
    stack: err.stack,
    statusCode,
    path: req.originalUrl,
    method: req.method,
    ip: req.ip,
    requestId: req.id,
  });

  const response = {
    message: isOperational ? message : 'Internal Server Error',
    requestId: req.id,
  };

  if (env.NODE_ENV !== 'production') {
    response.stack = err.stack;
    response.error = err;
  }

  res.status(statusCode).json(response);
});

// Socket.IO
io.on('connection', socket => {
  logger.info(`Socket connected: ${socket.id}`);
  socket.on('disconnect', () => {
    logger.info(`Socket disconnected: ${socket.id}`);
  });
});

// Graceful shutdown
const shutdown = async () => {
  try {
    logger.info('Shutdown initiated...');
    await mongoose.disconnect();
    server.close(() => {
      logger.info('Server closed');
      process.exit(0);
    });
  } catch (err) {
    logger.error('Error during shutdown', err);
    process.exit(1);
  }
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Start server
server.listen(env.PORT, () => {
  logger.info(`🚀 Server running on http://localhost:${env.PORT}`);
});
