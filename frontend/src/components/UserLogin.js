import React, { useState } from "react";
import axios from "axios";
import API_BASE_URL from "../config";
import "./UserLogin.css";

function UserLogin({ onLogin }) {
  const [userName, setUserName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!userName.trim()) {
      setError("Please enter your name");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/users`, {
        name: userName.trim(),
      });

      onLogin(response.data);
    } catch (err) {
      console.error("Error logging in:", err);
      setError("Failed to login. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="user-login">
      <div className="login-card">
        <div className="login-icon">💰</div>
        <h1>Expense Tracker</h1>
        <p className="login-subtitle">Track and share your expenses</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Enter your name"
              className="login-input"
              disabled={loading}
              autoFocus
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? "Loading..." : "Get Started"}
          </button>
        </form>

        <div className="login-info">
          <p>✓ Track your expenses</p>
          <p>✓ Share with other users</p>
          <p>✓ View shared expenses</p>
        </div>
      </div>
    </div>
  );
}

export default UserLogin;
