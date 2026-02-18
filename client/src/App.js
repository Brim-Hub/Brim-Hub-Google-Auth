// App.js
import React, { createContext, useContext, useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  Navigate,
  useNavigate
} from "react-router-dom";
import axios from "axios";
import { configureStore, createSlice } from "@reduxjs/toolkit";
import { Provider, useSelector, useDispatch } from "react-redux";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";

import Chat from "./Chat";


// === Axios setup ===
axios.defaults.baseURL = "http://localhost:4000";
axios.defaults.withCredentials = true;

// === Redux setup ===
const userSlice = createSlice({
  name: "user",
  initialState: { user: null },
  reducers: {
    setUser: (state, action) => { state.user = action.payload; },
    clearUser: (state) => { state.user = null; }
  }
});
const store = configureStore({ reducer: { user: userSlice.reducer } });

// === TanStack Query client ===
const queryClient = new QueryClient();

// === Auth Context ===
const AuthContext = createContext();
const AuthProvider = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Fetch current user on mount
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await axios.get("/auth/me");
        dispatch(userSlice.actions.setUser(res.data.user));
      } catch {
        dispatch(userSlice.actions.clearUser());
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [dispatch]);

  const login = async (email, password) => {
    const res = await axios.post("/auth/login", { email, password });
    dispatch(userSlice.actions.setUser(res.data.user));
  };

  const register = async (name, email, password) => {
    const res = await axios.post("/auth/register", { name, email, password });
    dispatch(userSlice.actions.setUser(res.data.user));
    navigate("/dashboard");
  };

  const logout = async () => {
    await axios.post("/auth/logout");
    dispatch(userSlice.actions.clearUser());
    navigate("/");
  };

  const googleLogin = () => {
    window.location.href = `${axios.defaults.baseURL}/auth/google`;
  };

  return (
    <AuthContext.Provider value={{ login, register, logout, googleLogin, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

// === Protected Route ===
const ProtectedRoute = ({ children }) => {
  const user = useSelector((state) => state.user.user);
  const { loading } = useContext(AuthContext);
  if (loading) return <div>Loading...</div>;
  return user ? children : <Navigate to="/login" />;
};

// === Navbar ===
const Navbar = () => {
  const user = useSelector((state) => state.user.user);
  const { logout } = useContext(AuthContext);
  return (
    <nav style={{ padding: 10, borderBottom: "1px solid #ccc" }}>
      <Link to="/">Home</Link> |{" "}
      {user ? (
        <>
          <Link to="/dashboard">Dashboard</Link> |{" "}
          <Link to="/private">Private</Link> |{" "}
          <button onClick={logout}>Logout</button>
        </>
      ) : (
        <>
          <Link to="/login">Login</Link> | <Link to="/register">Register</Link>
        </>
      )}
    </nav>
  );
};

// === Pages ===
const Home = () => (
  <div style={{ padding: 20 }}>
    <h1>Welcome to the App</h1>
    <p>
      <Link to="/login">Login</Link> | <Link to="/register">Register</Link>
    </p>
  </div>
);

const Login = () => {
  const { login, googleLogin } = useContext(AuthContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await login(form.email, form.password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>Login</h2>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <form onSubmit={handleSubmit}>
        <input
          name="email"
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={handleChange}
          required
        />
        <br />
        <input
          name="password"
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={handleChange}
          required
        />
        <br />
        <button type="submit">Login</button>
      </form>
      <br />
      <button onClick={googleLogin}>Login with Google</button>
      <p>
        Don't have an account? <Link to="/register">Register here</Link>.
      </p>
    </div>
  );
};

const Register = () => {
  const { register } = useContext(AuthContext);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await register(form.name, form.email, form.password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>Register</h2>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <form onSubmit={handleSubmit}>
        <input name="name" placeholder="Name" value={form.name} onChange={handleChange} required />
        <br />
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required />
        <br />
        <input
          name="password"
          type="password"
          placeholder="Password (min 6 chars)"
          value={form.password}
          onChange={handleChange}
          required
          minLength={6}
        />
        <br />
        <button type="submit">Register</button>
      </form>
    </div>
  );
};

// Dashboard with TanStack Query v5
const Dashboard = () => {
  const user = useSelector((state) => state.user.user); // <-- get user from Redux
  const dispatch = useDispatch();

  const logout = async () => {
    await axios.post("/auth/logout");
    dispatch(userSlice.actions.clearUser());
  };

  const { data, isLoading, error } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const res = await axios.get("/api/users");
      return res.data;
    }
  });

  return (
    <div style={{ padding: 20 }}>
      <h1>Dashboard</h1>
      <p>Welcome, <strong>{user?.name}</strong>!</p>
      <p>Email: {user?.email}</p>
      <button onClick={logout}>Logout</button>
      <hr />
      <h3>All Users</h3>
      {isLoading && <p>Loading users...</p>}
      {error && <p style={{ color: "red" }}>Error loading users</p>}
      <ul>
        {data?.map(u => <li key={u._id}>{u.name} ({u.email})</li>)}
      </ul>
    </div>
  );
};


const PrivatePage = () => (
  <div style={{ padding: 20 }}>
    <Chat/>
  </div>
);

// === Main App ===
export default function App() {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <Router>
          <AuthProvider>
            <Navbar />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/private" element={<ProtectedRoute><PrivatePage /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </AuthProvider>
        </Router>
      </QueryClientProvider>
    </Provider>
  );
}
