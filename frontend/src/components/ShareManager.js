import React, { useState, useEffect } from "react";
import axios from "axios";
import API_BASE_URL from "../config";
import "./ShareManager.css";

function ShareManager({ currentUser, onClose, onSuccess }) {
  const [allUsers, setAllUsers] = useState([]);
  const [sharedWith, setSharedWith] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState("");

  useEffect(() => {
    fetchUsers();
    fetchSharedWith();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/users`);
      // Filter out current user
      const otherUsers = response.data.filter((u) => u.id !== currentUser.id);
      setAllUsers(otherUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
    }
  };

  const fetchSharedWith = async () => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/users/${currentUser.id}/shared-with`,
      );
      setSharedWith(response.data);
    } catch (error) {
      console.error("Error fetching shared users:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleShareWith = async () => {
    if (!selectedUser) return;

    try {
      await axios.post(`${API_BASE_URL}/users/${currentUser.id}/share`, {
        sharedWithUserId: selectedUser,
      });

      onSuccess("Expenses shared successfully!");
      fetchSharedWith();
      setSelectedUser("");
    } catch (error) {
      console.error("Error sharing expenses:", error);
      alert("Failed to share expenses");
    }
  };

  const handleRemoveShare = async (userId) => {
    try {
      await axios.delete(
        `${API_BASE_URL}/users/${currentUser.id}/share/${userId}`,
      );

      onSuccess("Shared access removed");
      fetchSharedWith();
    } catch (error) {
      console.error("Error removing shared access:", error);
      alert("Failed to remove shared access");
    }
  };

  const availableUsers = allUsers.filter(
    (user) => !sharedWith.some((shared) => shared.id === user.id),
  );

  return (
    <div className="share-manager-overlay" onClick={onClose}>
      <div className="share-manager-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Manage Expense Sharing</h2>
          <button className="close-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          {loading ? (
            <div className="loading-spinner">Loading...</div>
          ) : (
            <>
              <div className="share-section">
                <h3>Share Your Expenses With:</h3>
                <div className="share-form">
                  <select
                    value={selectedUser}
                    onChange={(e) => setSelectedUser(e.target.value)}
                    className="user-select"
                  >
                    <option value="">Select a user...</option>
                    {availableUsers.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleShareWith}
                    disabled={!selectedUser}
                    className="share-btn"
                  >
                    Share
                  </button>
                </div>

                {availableUsers.length === 0 && sharedWith.length > 0 && (
                  <p className="info-text">
                    You've shared with all available users
                  </p>
                )}
                {allUsers.length === 0 && (
                  <p className="info-text">No other users in the system yet</p>
                )}
              </div>

              <div className="shared-list-section">
                <h3>Currently Sharing With:</h3>
                {sharedWith.length === 0 ? (
                  <p className="empty-message">
                    You haven't shared your expenses with anyone yet
                  </p>
                ) : (
                  <ul className="shared-list">
                    {sharedWith.map((user) => (
                      <li key={user.id} className="shared-item">
                        <div className="user-info">
                          <span className="user-icon">👤</span>
                          <span className="user-name">{user.name}</span>
                        </div>
                        <button
                          onClick={() => handleRemoveShare(user.id)}
                          className="remove-btn"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default ShareManager;
