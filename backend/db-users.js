const fs = require("fs");
const path = require("path");

// File paths
const DATA_DIR = path.join(__dirname, "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const SHARED_ACCESS_FILE = path.join(DATA_DIR, "shared_access.json");

/**
 * Read data from JSON file
 */
const readData = (filePath) => {
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, "utf8");
      return JSON.parse(data);
    }
    return [];
  } catch (error) {
    console.error(`Error reading ${filePath}:`, error);
    return [];
  }
};

/**
 * Write data to JSON file atomically
 */
const writeData = (filePath, data) => {
  try {
    const tempFile = `${filePath}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tempFile, filePath);
  } catch (error) {
    console.error(`Error writing ${filePath}:`, error);
    throw error;
  }
};

/**
 * Create or get user by name
 */
const createUser = (userName) => {
  const users = readData(USERS_FILE);

  // Check if user exists
  let user = users.find((u) => u.name.toLowerCase() === userName.toLowerCase());

  if (!user) {
    // Create new user
    user = {
      id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: userName,
      created_at: new Date().toISOString(),
    };
    users.push(user);
    writeData(USERS_FILE, users);
  }

  return user;
};

/**
 * Get all users
 */
const getAllUsers = () => {
  return readData(USERS_FILE);
};

/**
 * Get user by ID
 */
const getUserById = (userId) => {
  const users = readData(USERS_FILE);
  return users.find((u) => u.id === userId);
};

/**
 * Share access to expenses with another user
 */
const shareAccessWithUser = (ownerId, sharedWithUserId) => {
  const sharedAccess = readData(SHARED_ACCESS_FILE);

  // Check if already shared
  const existing = sharedAccess.find(
    (s) => s.owner_id === ownerId && s.shared_with_id === sharedWithUserId,
  );

  if (!existing) {
    sharedAccess.push({
      id: `share-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      owner_id: ownerId,
      shared_with_id: sharedWithUserId,
      created_at: new Date().toISOString(),
    });
    writeData(SHARED_ACCESS_FILE, sharedAccess);
  }

  return true;
};

/**
 * Remove shared access
 */
const removeSharedAccess = (ownerId, sharedWithUserId) => {
  const sharedAccess = readData(SHARED_ACCESS_FILE);
  const filtered = sharedAccess.filter(
    (s) => !(s.owner_id === ownerId && s.shared_with_id === sharedWithUserId),
  );
  writeData(SHARED_ACCESS_FILE, filtered);
  return true;
};

/**
 * Get users who have access to owner's expenses
 */
const getUsersWithAccess = (ownerId) => {
  const sharedAccess = readData(SHARED_ACCESS_FILE);
  const userIds = sharedAccess
    .filter((s) => s.owner_id === ownerId)
    .map((s) => s.shared_with_id);

  const users = readData(USERS_FILE);
  return users.filter((u) => userIds.includes(u.id));
};

/**
 * Get expenses that user has access to (own + shared)
 */
const getAccessibleUserIds = (userId) => {
  const sharedAccess = readData(SHARED_ACCESS_FILE);

  // Get users who shared with this user
  const sharedByOthers = sharedAccess
    .filter((s) => s.shared_with_id === userId)
    .map((s) => s.owner_id);

  // Include own ID
  return [userId, ...sharedByOthers];
};

module.exports = {
  createUser,
  getAllUsers,
  getUserById,
  shareAccessWithUser,
  removeSharedAccess,
  getUsersWithAccess,
  getAccessibleUserIds,
};
