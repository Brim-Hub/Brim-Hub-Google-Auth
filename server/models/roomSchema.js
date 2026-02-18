import mongoose from "mongoose";

const roomSchema = new mongoose.Schema({
  type: { type: String, enum: ["private", "group", "broadcast"], required: true },
  name: { type: String }, // Group or broadcast name
  description: { type: String }, // Optional group description
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
  admins: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // only for group/broadcast
  roles: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    role: { type: String, enum: ["member", "admin", "moderator"], default: "member" }
  }],
  lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
  pinnedMessages: [{ type: mongoose.Schema.Types.ObjectId, ref: "Message" }],
  starredMessages: [{ type: mongoose.Schema.Types.ObjectId, ref: "Message" }], // user-starred messages
  isMuted: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // muted users
  typing: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // currently typing users
  joinHistory: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    joinedAt: Date,
    leftAt: Date
  }],
  privacy: { type: String, enum: ["public", "private", "secret"], default: "private" },
  notificationsEnabled: { type: Boolean, default: true },
  messageCount: { type: Number, default: 0 }, // total messages in room
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  archived: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update timestamp automatically
roomSchema.pre("save", function(next){
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model("Room", roomSchema);
