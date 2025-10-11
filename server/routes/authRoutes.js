const express = require('express');
const passport = require('passport');
const util = require('util');
const User = require('../models/UserModel');
const { authLimiter } = require('../middleware/rateLimiters');
const asyncHandler = require('../middleware/asyncHandler');
const bcrypt = require('bcryptjs');
const env = require('../config/validateEnv');

const router = express.Router();

router.post('/register', authLimiter, asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const existing = await User.findOne({ email });
  if (existing) return res.status(400).json({ message: 'Email already registered' });

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  const user = new User({ name, email, passwordHash, salt });
  await user.save();

  const loginAsync = util.promisify(req.login.bind(req));
  await loginAsync(user);

  res.json({ message: 'Registered', user });
}));

router.post('/login', authLimiter, (req, res, next) => {
  passport.authenticate('local', async (err, user, info) => {
    if (err) return next(err);
    if (!user) return res.status(401).json({ message: info.message });

    const loginAsync = util.promisify(req.login.bind(req));
    await loginAsync(user);

    res.json({ message: 'Logged in', user });
  })(req, res, next);
});

router.post('/logout', (req, res, next) => {
  req.logout(err => {
    if (err) return next(err);
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.json({ message: 'Logged out' });
    });
  });
});

router.get('/me', (req, res) => {
  if (!req.user) return res.status(401).json({ message: 'Not logged in' });
  res.json({ user: req.user });
});

router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
router.get('/google/callback',
  passport.authenticate('google', { failureRedirect: '/', session: true }),
  (req, res) => {
    res.redirect(`${env.CLIENT_URL}/dashboard`)
  });

module.exports = router;
