
const express = require("express");
const router = express.Router();

const { authLimiter } = require("../middleware/rateLimitMiddleware");
const { protect } = require("../middleware/authMiddleware");
const { body, param } = require("express-validator");

const {
  register,
  login,
  forgotPassword,
  resetPassword,
  verifyEmail,
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
} = require("../controllers/authController");

const validate = require("../middleware/validationMiddleware");

// Register
router.post(
  "/register",
  authLimiter,
  [
    body("name")
      .isString()
      .trim()
      .notEmpty()
      .withMessage("Name is required")
      .isLength({ max: 50 })
      .withMessage("Name cannot exceed 50 characters"),

    body("username")
      .isString()
      .trim()
      .isLength({ min: 3, max: 30 })
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage("Username must be 3-30 characters and contain only letters, numbers, and underscores"),

    body("email")
      .isString()
      .trim()
      .isEmail()
      .withMessage("Enter a valid email")
      .normalizeEmail(),

    body("password")
      .isString()
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters"),

    validate,
  ],
  register
);

// Login
router.post(
  "/login",
  authLimiter,
  [
    body("email")
      .isString()
      .trim()
      .isEmail()
      .withMessage("Enter a valid email"),

    body("password")
      .isString()
      .notEmpty()
      .withMessage("Password is required"),

    validate,
  ],
  login
);

// Forgot Password
router.post(
  "/forgot-password",
  authLimiter,
  [
    body("email")
      .isString()
      .trim()
      .isEmail()
      .withMessage("Enter a valid email"),
    validate,
  ],
  forgotPassword
);

// 2FA Setup
router.post("/2fa/setup", protect, setupTwoFactor);

// 2FA Enable
router.post("/2fa/enable", protect, enableTwoFactor);

// 2FA Disable
router.post("/2fa/disable", protect, disableTwoFactor);

router.get(
  "/verify-email/:token",
  verifyEmail
);

// Reset Password
router.post(
  "/reset-password/:token",
  authLimiter,
  [
    param("token")
      .isString()
      .matches(/^[a-f0-9]{64}$/i)
      .withMessage("Invalid reset token"),

    body("password")
      .isString()
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters"),

    validate,
  ],
  resetPassword
);

module.exports = router;
