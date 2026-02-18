const express = require("express");
const router = express.Router();
const {
  createUser,
  getAllUsers,
  getUserById,
  shareAccessWithUser,
  removeSharedAccess,
  getUsersWithAccess,
  getAccessibleUserIds,
} = require("../db-users");

/**
 * POST /users - Create or get user
 */
router.post("/", (req, res) => {
  const { name } = req.body;

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return res.status(400).json({ error: "User name is required" });
  }

  try {
    const user = createUser(name.trim());
    res.status(200).json(user);
  } catch (error) {
    console.error("Error creating user:", error);
    res.status(500).json({ error: "Failed to create user" });
  }
});

/**
 * GET /users - Get all users
 */
router.get("/", (req, res) => {
  try {
    const users = getAllUsers();
    res.json(users);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

/**
 * GET /users/:id - Get user by ID
 */
router.get("/:id", (req, res) => {
  try {
    const user = getUserById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json(user);
  } catch (error) {
    console.error("Error fetching user:", error);
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

/**
 * POST /users/:id/share - Share expenses with another user
 */
router.post("/:id/share", (req, res) => {
  const { sharedWithUserId } = req.body;
  const ownerId = req.params.id;

  if (!sharedWithUserId) {
    return res.status(400).json({ error: "sharedWithUserId is required" });
  }

  try {
    // Verify both users exist
    const owner = getUserById(ownerId);
    const sharedWith = getUserById(sharedWithUserId);

    if (!owner || !sharedWith) {
      return res.status(404).json({ error: "User not found" });
    }

    if (ownerId === sharedWithUserId) {
      return res.status(400).json({ error: "Cannot share with yourself" });
    }

    shareAccessWithUser(ownerId, sharedWithUserId);
    res.json({
      message: `Successfully shared ${owner.name}'s expenses with ${sharedWith.name}`,
    });
  } catch (error) {
    console.error("Error sharing access:", error);
    res.status(500).json({ error: "Failed to share access" });
  }
});

/**
 * DELETE /users/:id/share/:sharedUserId - Remove shared access
 */
router.delete("/:id/share/:sharedUserId", (req, res) => {
  const { id, sharedUserId } = req.params;

  try {
    removeSharedAccess(id, sharedUserId);
    res.json({ message: "Shared access removed successfully" });
  } catch (error) {
    console.error("Error removing shared access:", error);
    res.status(500).json({ error: "Failed to remove shared access" });
  }
});

/**
 * GET /users/:id/shared-with - Get users who have access to this user's expenses
 */
router.get("/:id/shared-with", (req, res) => {
  try {
    const users = getUsersWithAccess(req.params.id);
    res.json(users);
  } catch (error) {
    console.error("Error fetching shared users:", error);
    res.status(500).json({ error: "Failed to fetch shared users" });
  }
});

/**
 * GET /users/:id/accessible - Get all user IDs accessible to this user
 */
router.get("/:id/accessible", (req, res) => {
  try {
    const userIds = getAccessibleUserIds(req.params.id);
    res.json({ userIds });
  } catch (error) {
    console.error("Error fetching accessible users:", error);
    res.status(500).json({ error: "Failed to fetch accessible users" });
  }
});

module.exports = router;
