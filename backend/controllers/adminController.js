
const mongoose = require("mongoose");
const User = require("../models/User");

// Escape special regex characters
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Validate pagination parameters
const getPaginationValue = (value, defaultValue, maxValue) => {
  if (value === undefined) return defaultValue;

  if (
    typeof value !== "string" ||
    !/^\d+$/.test(value)
  ) {
    return null;
  }

  const number = Number(value);

  if (
    !Number.isSafeInteger(number) ||
    number < 1 ||
    number > maxValue
  ) {
    return null;
  }

  return number;
};

// Public user fields only
const safeUserFields =
  "name username email role isActive lastLogin createdAt updatedAt";

// Check whether another admin exists
const hasAnotherAdmin = async (userId, activeOnly = false) => {
  const query = {
    role: "admin",
    _id: { $ne: userId },
  };

  if (activeOnly) {
    query.isActive = true;
  }

  return (await User.countDocuments(query)) > 0;
};

// Get all users with search and pagination
const getAllUsers = async (req, res) => {
  try {
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    if (req.query.search !== undefined &&
        typeof req.query.search !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid search parameter.",
      });
    }

    if (search.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Search query is too long.",
      });
    }

    const page = getPaginationValue(req.query.page, 1, 1000000);
    const limit = getPaginationValue(req.query.limit, 10, 100);

    if (page === null || limit === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters.",
      });
    }

    const query = {};

    if (search) {
      const safeSearch = escapeRegex(search);

      query.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { username: { $regex: safeSearch, $options: "i" } },
        { email: { $regex: safeSearch, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;

    const [users, totalUsers] = await Promise.all([
      User.find(query)
        .select(safeUserFields)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      User.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      pagination: {
        totalUsers,
        currentPage: page,
        totalPages: Math.ceil(totalUsers / limit),
        limit,
      },
      users,
    });
  } catch (error) {
    console.error("Get all users error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch users.",
    });
  }
};

// Update user role
const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (typeof role !== "string" ||
        !["user", "admin"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Role must be user or admin.",
      });
    }

    if (req.user._id.toString() === id) {
      return res.status(403).json({
        success: false,
        message: "You cannot change your own role.",
      });
    }

    const existingUser = await User.findById(id);

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Prevent removing the last admin
    if (
      existingUser.role === "admin" &&
      role === "user"
    ) {
      const anotherAdmin = await hasAnotherAdmin(existingUser._id);

      if (!anotherAdmin) {
        return res.status(403).json({
          success: false,
          message: "Cannot remove the last admin.",
        });
      }
    }

    const user = await User.findByIdAndUpdate(
      id,
      { $set: { role } },
      { new: true, runValidators: true }
    ).select(safeUserFields);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      user,
    });
  } catch (error) {
    console.error("Update role error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update user role.",
    });
  }
};

// Activate / Deactivate user account
const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be a boolean.",
      });
    }

    if (
      req.user._id.toString() === id &&
      isActive === false
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot deactivate your own account.",
      });
    }

    const existingUser = await User.findById(id);

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Prevent deactivating the last active admin
    if (
      existingUser.role === "admin" &&
      existingUser.isActive &&
      isActive === false
    ) {
      const anotherActiveAdmin = await hasAnotherAdmin(
        existingUser._id,
        true
      );

      if (!anotherActiveAdmin) {
        return res.status(403).json({
          success: false,
          message: "Cannot deactivate the last active admin.",
        });
      }
    }

    const user = await User.findByIdAndUpdate(
      id,
      { $set: { isActive } },
      { new: true, runValidators: true }
    ).select(safeUserFields);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `User account ${isActive ? "activated" : "deactivated"} successfully.`,
      user,
    });
  } catch (error) {
    console.error("Update status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update user status.",
    });
  }
};

// Delete user account
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (req.user._id.toString() === id) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete your own account.",
      });
    }

    const existingUser = await User.findById(id);

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Prevent deleting the last admin
    if (existingUser.role === "admin") {
      const anotherAdmin = await hasAnotherAdmin(existingUser._id);

      if (!anotherAdmin) {
        return res.status(403).json({
          success: false,
          message: "Cannot delete the last admin.",
        });
      }
    }

    await User.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "User deleted successfully.",
    });
  } catch (error) {
    console.error("Delete user error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete user.",
    });
  }
};

module.exports = {
  getAllUsers,
  updateUserRole,
  updateUserStatus,
  deleteUser,
};
