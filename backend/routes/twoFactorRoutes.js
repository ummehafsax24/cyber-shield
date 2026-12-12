const express = require("express");
const router = express.Router();
const { twoFactorLimiter } = require("../middleware/rateLimitMiddleware");
const {
  setupTwoFactor,
  verifyTwoFactorSetup,
  disableTwoFactor,
} = require("../controllers/twoFactorController");

const { protect } = require("../middleware/authMiddleware");

router.post("/setup", protect, setupTwoFactor);

router.post("/verify", protect, twoFactorLimiter, verifyTwoFactorSetup);

router.post("/disable", protect, twoFactorLimiter, disableTwoFactor);

module.exports = router;