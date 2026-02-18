import { useEffect, useState, useRef } from "react";
import { useSelector } from "react-redux";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { io } from "socket.io-client";

const Chat = () => {
  const user = useSelector((state) => state.user.user);

  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [roomId, setRoomId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [rooms, setRooms] = useState([]);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [selectedGroupUsers, setSelectedGroupUsers] = useState([]);
  const [groupName, setGroupName] = useState("");
  const [typingUsers, setTypingUsers] = useState([]);
  const messagesEndRef = useRef(null);

  // ================= SOCKET SETUP =================
  useEffect(() => {
    if (!user) return;

    const s = io("http://localhost:4000", { withCredentials: true });
    setSocket(s);

    s.on("connect", () => console.log("✅ Connected:", s.id));
    s.on("onlineUsers", setOnlineUsers);
    s.on("allRooms", setRooms);

    s.on("groupCreated", (room) => setRooms((prev) => [...prev, room]));

    s.on("roomJoined", ({ room, messages }) => {
      setRoomId(room._id);
      setMessages(messages || []);
      setActiveChat(room);
    });

    s.on("newMessage", (msg) => {
      if (msg.room === roomId) setMessages((prev) => [...prev, msg]);
      else showNotification(msg);
    });

    s.on("messageDeleted", (msgId) =>
      setMessages((prev) => prev.filter((m) => m._id !== msgId))
    );

    s.on("typing", ({ userId, isTyping }) => {
      setTypingUsers((prev) =>
        isTyping ? [...new Set([...prev, userId])] : prev.filter((id) => id !== userId)
      );
    });

    return () => s.disconnect();
  }, [user, roomId]);

  // ================= FETCH USERS =================
  const { data: users = [], isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const res = await axios.get("/api/users");
      return res.data.filter((u) => u._id !== user._id);
    },
  });

  // ================= HELPERS =================
  const scrollToBottom = () =>
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });

  useEffect(() => scrollToBottom(), [messages]);

  const showNotification = (msg) => {
    if (Notification.permission !== "granted") Notification.requestPermission();
    else
      new Notification("New message", {
        body: msg.content,
      });
  };

  const isUserOnline = (id) => onlineUsers.includes(id);

  const sortedUsers = [...users].sort((a, b) => a.name.localeCompare(b.name));

  // ================= ACTIONS =================
  const startChat = (targetUser) => {
    socket?.emit("startPrivateChat", { targetUserId: targetUser._id });
  };

  const startGroupChat = (room) => {
    socket?.emit("joinRoom", { roomId: room._id });
  };

  const sendMessage = () => {
    if (!newMessage.trim() || !roomId) return;
    const tempMsg = {
      sender: user._id,
      content: newMessage,
      createdAt: new Date(),
      senderName: user.name,
    };
    setMessages((prev) => [...prev, tempMsg]);
    socket?.emit("sendMessage", { roomId, content: newMessage });
    setNewMessage("");
    socket?.emit("typing", { roomId, isTyping: false });
  };

  const deleteMessage = (msg) => {
    if (msg.sender !== user._id) return;
    socket?.emit("deleteMessage", { messageId: msg._id });
  };

  const toggleUserSelection = (id) => {
    setSelectedGroupUsers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const createGroup = () => {
    if (!groupName.trim() || !selectedGroupUsers.length) return;
    socket?.emit("createGroup", {
      name: groupName.trim(),
      memberIds: selectedGroupUsers,
    });
    setGroupName("");
    setSelectedGroupUsers([]);
    setShowGroupModal(false);
  };

  // ================= UI =================
  return (
    <div style={{ display: "flex", height: "90vh", background: "#121212", color: "#fff" }}>
      {/* SIDEBAR */}
      <div style={{ width: 300, background: "#1f1f1f", padding: 15, overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
          <h2>Chats</h2>
          <button
            onClick={() => setShowGroupModal(true)}
            style={{
              background: "#ff6b6b",
              color: "#fff",
              borderRadius: 8,
              padding: "6px 10px",
              border: "none",
              cursor: "pointer",
            }}
          >
            + Group
          </button>
        </div>

        {isLoading && <p>Loading users...</p>}

        {sortedUsers.map((u) => (
          <div
            key={u._id}
            onClick={() => startChat(u)}
            style={{
              display: "flex",
              alignItems: "center",
              padding: "8px 12px",
              marginBottom: 5,
              cursor: "pointer",
              borderRadius: 10,
              background: activeChat?._id === u._id ? "#333" : "transparent",
            }}
          >
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                background: isUserOnline(u._id) ? "#4cd137" : "#777",
                marginRight: 10,
              }}
            />
            <strong>{u.name}</strong>
          </div>
        ))}

        {rooms.map((r) => (
          <div
            key={r._id}
            onClick={() => startGroupChat(r)}
            style={{
              padding: "10px 12px",
              marginBottom: 5,
              cursor: "pointer",
              borderRadius: 10,
              background: activeChat?._id === r._id ? "#333" : "transparent",
            }}
          >
            {r.type === "group" ? "👥 " : "💬 "}
            {r.name || "Private Chat"}
          </div>
        ))}
      </div>

      {/* CHAT PANEL */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#181818" }}>
        <div style={{ padding: 15, borderBottom: "1px solid #333", fontWeight: "bold" }}>
          {activeChat ? activeChat.name || "Chat" : "Select a chat"}
        </div>

        <div style={{ flex: 1, padding: 20, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
          {messages.map((m) => {
            const isMe = m.sender === user._id;
            return (
              <div
                key={m._id || m.createdAt}
                style={{
                  alignSelf: isMe ? "flex-end" : "flex-start",
                  background: isMe ? "#4cd137" : "#2f2f2f",
                  padding: 10,
                  borderRadius: 18,
                  maxWidth: "65%",
                  position: "relative",
                }}
              >
                {activeChat?.type === "group" && (
                  <div style={{ fontSize: 12, fontWeight: "bold" }}>
                    {isMe ? "You" : m.senderName}
                  </div>
                )}
                {m.content}

                <div style={{ fontSize: 10, textAlign: "right", opacity: 0.7 }}>
                  {new Date(m.createdAt).toLocaleTimeString()}
                </div>

                {isMe && (
                  <button
                    onClick={() => deleteMessage(m)}
                    style={{
                      position: "absolute",
                      top: 2,
                      right: 4,
                      fontSize: 10,
                      color: "#ff6b6b",
                      border: "none",
                      background: "transparent",
                      cursor: "pointer",
                    }}
                  >
                    x
                  </button>
                )}
              </div>
            );
          })}

          {typingUsers.length > 0 && <div style={{ fontSize: 12, color: "#aaa" }}>Someone is typing...</div>}

          <div ref={messagesEndRef} />
        </div>

        {activeChat && (
          <div style={{ display: "flex", padding: 15, gap: 10, borderTop: "1px solid #333" }}>
            <input
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                socket?.emit("typing", { roomId, isTyping: e.target.value.length > 0 });
              }}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Type a message..."
              style={{
                flex: 1,
                padding: "12px 18px",
                borderRadius: 25,
                border: "none",
                background: "#2f2f2f",
                color: "#fff",
              }}
            />
            <button
              onClick={sendMessage}
              style={{
                background: "#ff6b6b",
                color: "#fff",
                borderRadius: 25,
                padding: "0 22px",
                fontWeight: "bold",
                border: "none",
                cursor: "pointer",
              }}
            >
              Send
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;
