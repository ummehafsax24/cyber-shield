const User = require("../models/User");
const bcrypt = require("bcryptjs");
const {
  generateTwoFactorSecret,
  verifyTwoFactorCode,
} = require("../utils/twoFactor");

const { encrypt, decrypt } = require("../utils/encryption");

// Generate 2FA QR Code
const setupTwoFactor = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      "+twoFactorSecret"
    );
    if (!user) {
        return res.status(404).json({
            success: false,
            message: "User not found",
        });
    }
    if (user.isTwoFactorEnabled) {
      return res.status(400).json({
        success: false,
        message: "2FA is already enabled",
      });
    }
    if (user.twoFactorSecret) {
        return res.status(400).json({
            success: false,
            message: "2FA setup is already pending. Please verify your existing QR code.",
        });
    }
    const { secret, qrCode } = await generateTwoFactorSecret(
      user.username
    );

    user.twoFactorSecret = encrypt(secret);
    await user.save();

    res.status(200).json({
      success: true,
      message: "Scan this QR code with your Authenticator app",
      qrCode,
    });
  } catch (error) {
    console.error("2FA setup error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not setup 2FA",
    });
  }
};

// Verify 2FA Setup
const verifyTwoFactorSetup = async (req, res) => {
  try {
    const { token } = req.body;

    if (!/^\d{6}$/.test(token || "")) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 6-digit code",
      });
    }

    const user = await User.findById(req.user._id).select(
      "+twoFactorSecret"
    );

    if (!user || !user.twoFactorSecret) {
      return res.status(400).json({
        success: false,
        message: "Please setup 2FA first",
      });
    }

    const secret = decrypt(user.twoFactorSecret);

    const isValid = verifyTwoFactorCode(secret, token);

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid authentication code",
      });
    }

    user.isTwoFactorEnabled = true;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Two-Factor Authentication enabled successfully",
    });
  } catch (error) {
    console.error("2FA verification error:", error.message);

    res.status(500).json({
      success: false,
      message: "2FA verification failed",
    });
  }
};


// Disable Two-Factor Authentication
const disableTwoFactor = async (req, res) => {
  try {
    const { password, token } = req.body;

    if (!password || !/^\d{6}$/.test(token || "")) {
      return res.status(400).json({
        success: false,
        message: "Password and valid 6-digit OTP are required",
      });
    }

    const user = await User.findById(req.user._id).select(
      "+password +twoFactorSecret"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.isTwoFactorEnabled || !user.twoFactorSecret) {
      return res.status(400).json({
        success: false,
        message: "2FA is not enabled",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Incorrect password",
      });
    }

    const secret = decrypt(user.twoFactorSecret);
    const isTokenValid = verifyTwoFactorCode(secret, token);

    if (!isTokenValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication code",
      });
    }

    user.isTwoFactorEnabled = false;
    user.twoFactorSecret = null;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Two-Factor Authentication disabled successfully",
    });
  } catch (error) {
    console.error("2FA disable error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not disable 2FA",
    });
  }
};

module.exports = {
  setupTwoFactor,
  verifyTwoFactorSetup,
  disableTwoFactor,
};