const mongoose = require('mongoose');
const { Schema } = mongoose;

// ----------------------------
// Subschemas
// ----------------------------

const BackupCodeSchema = new Schema({
  code: { type: String, required: true },
  used: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });

const DeviceInfoSchema = new Schema({
  deviceId: { type: String, required: true },
  deviceType: {
    type: String,
    enum: ['desktop', 'mobile', 'tablet', 'other'],
    default: 'other',
  },
  os: String,
  browser: String,
  ip: String,
  lastUsed: { type: Date, default: Date.now },
  failedLoginAttempts: { type: Number, default: 0 },
  userAgent: String,
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [0, 0],
    }
  }
}, { _id: false });

const ConsentLogSchema = new Schema({
  consentType: { type: String, required: true },
  consentGiven: { type: Boolean, required: true },
  timestamp: { type: Date, default: Date.now },
  ip: String,
  userAgent: String,
  documentVersion: String,
}, { _id: false });

// ----------------------------
// Main User Schema
// ----------------------------

const UserSchema = new Schema({
  name: { type: String, required: true, trim: true },
  
  email: { 
    type: String, 
    required: true, 
    unique: true, 
    lowercase: true, 
    trim: true, 
    index: true 
  },
  
  passwordHash: String, // hashed password
  salt: String,         // optional salt if you want to store it
  
  mfaEnabled: { type: Boolean, default: false },
  mfaSecret: String,    // e.g. for TOTP
  
  backupCodes: [BackupCodeSchema],
  
  oauthProviders: [{
    provider: { 
      type: String, 
      enum: ['google', 'facebook', 'apple', 'microsoft'], 
      required: true 
    },
    oauthId: { type: String, required: true },
    accessToken: String,
    refreshToken: String,
    tokenExpiry: Date,
    profilePic: String,
    email: String,
  }],
  
  roles: [{
    type: String,
    enum: ['admin', 'user'],
    required: true,
    default: 'user'
  }],
  
  status: {
    active: { type: Boolean, default: true },
    suspended: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },
    deleted: { type: Boolean, default: false },
    lockedOut: { type: Boolean, default: false, expires: '1h' }, // auto expires after 1 hour if locked out
    lockReason: String,
  },
  
  deviceInfo: [DeviceInfoSchema],
  
  consentLogs: [ConsentLogSchema],
  
  localization: {
    language: { type: String, default: 'en', trim: true },
    timezone: { type: String, default: 'UTC', trim: true },
    accessibilityPrefs: Schema.Types.Mixed,
  },
  
  lastLogin: Date,
  lastActivity: Date,
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: Date,
});

// Update updatedAt before save
UserSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('User', UserSchema);
