const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const bcrypt = require('bcryptjs');
const User = require('../models/UserModel');
const env = require('./validateEnv');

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
    if (!user || !user.passwordHash) return done(null, false, { message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) return done(null, false, { message: 'Incorrect password' });

    return done(null, user);
  } catch (err) {
    done(err);
  }
}));

passport.use(new GoogleStrategy({
  clientID: env.GOOGLE_CLIENT_ID,
  clientSecret: env.GOOGLE_CLIENT_SECRET,
  callbackURL: "/auth/google/callback"
}, async (accessToken, refreshToken, profile, done) => {
  try {
    const email = profile.emails?.[0]?.value;
    let user = await User.findOne({ email });

    if (!user) {
      user = new User({
        name: profile.displayName,
        email,
        oauthProviders: [{
          provider: 'google',
          oauthId: profile.id,
          accessToken,
          refreshToken,
          profilePic: profile.photos?.[0]?.value,
        }]
      });
      await user.save();
    } else {
      const providerExists = user.oauthProviders.some(p => p.provider === 'google');
      if (!providerExists) {
        user.oauthProviders.push({
          provider: 'google',
          oauthId: profile.id,
          accessToken,
          refreshToken,
          profilePic: profile.photos?.[0]?.value,
        });
        await user.save();
      }
    }

    done(null, user);
  } catch (err) {
    done(err);
  }
}));

module.exports = passport;
