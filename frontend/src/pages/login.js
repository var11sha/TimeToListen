import { useState } from "react";
import ThemeToggle from "../components/ThemeToggle";
import AIAgent from "../components/AIAgent";
import "../css/login.css";

function Login() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [message, setMessage] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("Checking...");

    try {
      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      console.log('data: ', data);
      if (response.ok) {
        setMessage("✅ Login Successful!");
        localStorage.setItem("authToken", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        console.log("User:", data.user);
        //session management
        setTimeout(() => {
          window.location.href = "/";
        }, 3000);
      } else {
        setMessage("❌ " + data.message);
      }

    } catch (error) {
      setMessage("Server error");
    }
  };

  return (
    <>
      <div className="login-page">
      <div style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 10 }}>
        <ThemeToggle />
      </div>

      {/* Floating Music Notes Texture Background */}
      <div className="music-note note-1">🎵</div>
      <div className="music-note note-2">🎶</div>
      <div className="music-note note-3">🎼</div>
      <div className="music-note note-4">🎧</div>
      <div className="music-note note-5">🎸</div>
      <div className="music-note note-6">🎹</div>
      <div className="music-note note-7">🎤</div>
      <div className="music-note note-8">🎵</div>
      <div className="music-note note-9">🎶</div>
      <div className="music-note note-10">🎼</div>
      <div className="music-note note-11">🎧</div>
      <div className="music-note note-12">🎸</div>
      <div className="music-note note-13">🎹</div>
      <div className="music-note note-14">🎤</div>
      <div className="music-note note-15">🎵</div>

      <div className="form-container">
        <h2>Login</h2>
        <form id="loginForm" onSubmit={handleSubmit}>
          {/* Email Field */}
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              placeholder="name@example.com"
              onChange={handleChange}
              value={formData.email}
              required
            />
          </div>

          {/* Password Field */}
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              placeholder="Enter your password"
              onChange={handleChange}
              value={formData.password}
              required
            />
          </div>

          {/* Submit Button */}
          <button type="submit" className="btn-submit">Login</button>
        </form>

        {message && <p style={{ marginTop: "10px", textAlign: "center", color: message.includes("✅") ? "#28a745" : "#dc3545" }}>{message}</p>}

        <div className="form-footer">
          Don't have an account? <a href="/signup">Sign up</a>
        </div>
      </div>
    </div>
    <AIAgent />
  </>
);
}

export default Login;
