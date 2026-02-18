import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

  // Message content
  content: { type: String },
  type: { type: String, enum: ["text","media","system","announcement","poll"], default: "text" },
  mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

  // Media support
  media: [{
    url: String,
    type: { type: String, enum: ["image","video","file","audio"] },
    name: String,
    size: Number,
    thumbnail: String,
  }],

  // Threading & replies
  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
  replyCount: { type: Number, default: 0 },

  // Status tracking
  status: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    state: { type: String, enum: ["sent","delivered","seen"], default: "sent" },
    readAt: Date
  }],

  // Reactions & pinned/starred
  reactions: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    type: { type: String, enum: ["like","love","laugh","sad","angry","wow"] }
  }],
  pinned: { type: Boolean, default: false },
  starredBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

  // Forwarding & scheduling
  forwardedFrom: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
  scheduledAt: { type: Date },

  // Message priority & encryption
  priority: { type: String, enum: ["normal","high","urgent"], default: "normal" },
  encrypted: { type: Boolean, default: false },

  // System info for events
  systemInfo: { type: Object },

  edited: { type: Boolean, default: false },
  deleted: { type: Boolean, default: false },
}, { timestamps: true });

export default mongoose.model("Message", messageSchema);
