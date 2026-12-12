
const express = require("express");
const router = express.Router();
const { body, param } = require("express-validator");

const {
  protect,
  adminOnly,
} = require("../middleware/authMiddleware");

const validate = require("../middleware/validationMiddleware");

const {
  getAllUsers,
  updateUserRole,
  updateUserStatus,
  deleteUser,
} = require("../controllers/adminController");

// All admin routes require authentication and admin authorization
router.use(protect, adminOnly);

// Get all users
router.get("/users", getAllUsers);

// Update user role
router.patch(
  "/users/:id/role",
  [
    param("id")
      .isMongoId()
      .withMessage("Invalid user ID."),

    body("role")
      .custom((value) =>
        typeof value === "string" &&
        ["user", "admin"].includes(value)
      )
      .withMessage("Role must be user or admin."),

    validate,
  ],
  updateUserRole
);

// Activate / Deactivate user
router.patch(
  "/users/:id/status",
  [
    param("id")
      .isMongoId()
      .withMessage("Invalid user ID."),

    body("isActive")
      .custom((value) => typeof value === "boolean")
      .withMessage("isActive must be a boolean."),

    validate,
  ],
  updateUserStatus
);

// Delete user
router.delete(
  "/users/:id",
  [
    param("id")
      .isMongoId()
      .withMessage("Invalid user ID."),

    validate,
  ],
  deleteUser
);

module.exports = router;
