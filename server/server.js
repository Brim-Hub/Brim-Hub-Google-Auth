const http = require("http");
const { Server } = require("socket.io");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const passport = require("passport");
const mongoose = require("mongoose");

const app = require("./app");
const env = require("./config/validateEnv");
const connectDB = require("./config/database");

connectDB(env.MONGO_URI);

// MODELS
const Message = require("./models/messageSchema").default;
const Room = require("./models/roomSchema").default;

// SESSION
const sessionMiddleware = session({
  secret: env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: env.MONGO_URI }),
  cookie: { secure: false, httpOnly: true, maxAge: 86400000 },
});

app.use(sessionMiddleware);
app.use(passport.initialize());
app.use(passport.session());

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: env.CLIENT_URL, credentials: true },
});

// AUTH MIDDLEWARE
io.use((socket, next) => {
  sessionMiddleware(socket.request, {}, () => {
    passport.initialize()(socket.request, {}, () => {
      passport.session()(socket.request, {}, next);
    });
  });
});

// ONLINE USERS
const onlineUsers = new Map();

io.on("connection", async (socket) => {
  const user = socket.request.user;
  if (!user) return socket.disconnect();

  const userId = user._id.toString();

  // Track online
  const sockets = onlineUsers.get(userId) || [];
  onlineUsers.set(userId, [...sockets, socket.id]);
  io.emit("onlineUsers", Array.from(onlineUsers.keys()));

  // Send user rooms
  const rooms = await Room.find({ members: userId }).lean();
  socket.emit("allRooms", rooms);

  // ================================
  // PRIVATE CHAT (AUTO CREATE)
  // ================================
  socket.on("startPrivateChat", async ({ targetUserId }) => {
    let room = await Room.findOne({
      type: "private",
      members: { $all: [userId, targetUserId], $size: 2 },
    });

    if (!room) {
      room = await Room.create({
        type: "private",
        members: [userId, targetUserId],
        createdBy: userId,
      });
    }

    socket.join(room._id.toString());

    const messages = await Message.find({ room: room._id })
      .sort({ createdAt: 1 })
      .populate("sender", "name")
      .lean();

    socket.emit("roomJoined", { room, messages });
  });

  // ================================
  // CREATE GROUP
  // ================================
  socket.on("createGroup", async ({ name, memberIds }) => {
    const room = await Room.create({
      type: "group",
      name,
      members: [userId, ...memberIds],
      admins: [userId],
      createdBy: userId,
      joinHistory: memberIds.map(id => ({
        user: id,
        joinedAt: new Date(),
      })),
    });

    room.members.forEach(member => {
      onlineUsers.get(member.toString())?.forEach(sid => {
        io.to(sid).emit("groupCreated", room);
      });
    });
  });

  // ================================
  // JOIN ROOM
  // ================================
  socket.on("joinRoom", async ({ roomId }) => {
    const room = await Room.findById(roomId);
    if (!room) return;

    if (!room.members.includes(user._id)) return;

    socket.join(roomId);

    const messages = await Message.find({ room: roomId })
      .sort({ createdAt: 1 })
      .populate("sender", "name")
      .lean();

    socket.emit("roomJoined", { room, messages });
  });

  // ================================
  // SEND MESSAGE
  // ================================
  socket.on("sendMessage", async (data) => {
    const { roomId, content, media, replyTo, mentions, priority } = data;

    const room = await Room.findById(roomId);
    if (!room || !room.members.includes(user._id)) return;

    const message = await Message.create({
      room: roomId,
      sender: userId,
      content,
      media,
      replyTo,
      mentions,
      priority,
      status: room.members.map(member => ({
        user: member,
        state: member.equals(user._id) ? "seen" : "sent",
      })),
    });

    // Update room
    room.lastMessage = message._id;
    room.messageCount += 1;
    await room.save();

    const populatedMessage = await message.populate("sender", "name");

    io.to(roomId).emit("newMessage", populatedMessage);
  });

  // ================================
  // EDIT MESSAGE
  // ================================
  socket.on("editMessage", async ({ messageId, content }) => {
    const message = await Message.findById(messageId);
    if (!message) return;
    if (!message.sender.equals(user._id)) return;

    message.content = content;
    message.edited = true;
    await message.save();

    io.to(message.room.toString()).emit("messageEdited", message);
  });

  // ================================
  // DELETE MESSAGE (SOFT DELETE)
  // ================================
  socket.on("deleteMessage", async ({ messageId }) => {
    const message = await Message.findById(messageId);
    if (!message) return;

    const room = await Room.findById(message.room);
    const isAdmin = room.admins?.some(a => a.equals(user._id));

    if (!message.sender.equals(user._id) && !isAdmin) return;

    message.deleted = true;
    message.content = "This message was deleted";
    await message.save();

    io.to(room._id.toString()).emit("messageDeleted", message);
  });

  // ================================
  // REACTIONS
  // ================================
  socket.on("reactMessage", async ({ messageId, type }) => {
    const message = await Message.findById(messageId);
    if (!message) return;

    message.reactions.push({ user: userId, type });
    await message.save();

    io.to(message.room.toString()).emit("messageReacted", message);
  });

  // ================================
  // READ RECEIPTS
  // ================================
  socket.on("markSeen", async ({ roomId }) => {
    await Message.updateMany(
      { room: roomId, "status.user": userId },
      { $set: { "status.$[elem].state": "seen" } },
      {
        arrayFilters: [{ "elem.user": userId }],
      }
    );

    io.to(roomId).emit("messagesSeen", { userId });
  });

  // ================================
  // TYPING
  // ================================
  socket.on("typing", ({ roomId, isTyping }) => {
    socket.to(roomId).emit("typing", { userId, isTyping });
  });

  // ================================
  // DISCONNECT
  // ================================
  socket.on("disconnect", () => {
    const remaining =
      onlineUsers.get(userId)?.filter(id => id !== socket.id) || [];

    if (remaining.length) onlineUsers.set(userId, remaining);
    else onlineUsers.delete(userId);

    io.emit("onlineUsers", Array.from(onlineUsers.keys()));
  });
});

server.listen(env.PORT, () =>
  console.log(`🚀 Server running on port ${env.PORT}`)
);
// Graceful shutdown
const shutdown = async () => {
  logger.info('🛑 Shutting down...');
  await server.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);