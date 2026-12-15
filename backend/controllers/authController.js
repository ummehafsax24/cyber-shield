
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const { encrypt, decrypt } = require("../utils/encryption");

const {
  generateTwoFactorSecret,
  verifyTwoFactorCode,
} = require("../utils/twoFactor");
const crypto = require("crypto");
const { generateResetToken } = require("../utils/passwordReset");
const nodemailer = require("nodemailer");
const jwt = require("jsonwebtoken");

// Escape HTML
const escapeHtml = (value) => {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
};

// Validate email
const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// Create email transporter
const createTransporter = () => {
  const port = Number(process.env.EMAIL_PORT);

  if (
    !process.env.EMAIL_HOST ||
    !process.env.EMAIL_USER ||
    !process.env.EMAIL_PASS ||
    ![465, 587].includes(port)
  ) {
    throw new Error("Email configuration is incomplete.");
  }

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

// Atomically record failed login attempts
const recordFailedLogin = async (userId) => {
  const now = new Date();
  const lockExpiry = new Date(now.getTime() + 15 * 60 * 1000);

  return User.findOneAndUpdate(
    { _id: userId },
    [
      {
        $set: {
          failedLoginAttempts: {
            $cond: [
              {
                $and: [
                  { $ne: ["$lockUntil", null] },
                  { $lte: ["$lockUntil", now] },
                ],
              },
              0,
              { $ifNull: ["$failedLoginAttempts", 0] },
            ],
          },

          lockUntil: {
            $cond: [
              {
                $and: [
                  { $ne: ["$lockUntil", null] },
                  { $lte: ["$lockUntil", now] },
                ],
              },
              null,
              "$lockUntil",
            ],
          },
        },
      },
      {
        $set: {
          failedLoginAttempts: {
            $add: ["$failedLoginAttempts", 1],
          },
        },
      },
      {
        $set: {
          lockUntil: {
            $cond: [
              { $gte: ["$failedLoginAttempts", 5] },
              lockExpiry,
              "$lockUntil",
            ],
          },
        },
      },
    ],
    {
    new: true,
    updatePipeline: true,
    }
  );
};

// Register a new user

// Register a new user
const register = async (req, res) => {
  try {
    const { name, username, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof username !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !username.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields must be valid strings.",
      });
    }

    const cleanName = name.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Name cannot exceed 50 characters.",
      });
    }

    if (!/^[a-zA-Z0-9_]{3,30}$/.test(cleanUsername)) {
      return res.status(400).json({
        success: false,
        message: "Username must be 3-30 characters and contain only letters, numbers, or underscores.",
      });
    }

    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email.",
      });
    }

    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters and cannot exceed 72 bytes.",
      });
    }

    const existingUser = await User.findOne({
      $or: [
        { email: cleanEmail },
        { username: cleanUsername },
      ],
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email or username already exists.",
      });
    }

    if (!process.env.CLIENT_URL) {
      throw new Error("CLIENT_URL is not configured.");
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user as unverified
    const user = await User.create({
      name: cleanName,
      username: cleanUsername,
      email: cleanEmail,
      password: hashedPassword,
      isEmailVerified: false,
    });

    // Generate secure verification token
    const verificationToken = crypto.randomBytes(32).toString("hex");

    const hashedVerificationToken = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    user.emailVerificationToken = hashedVerificationToken;
    user.emailVerificationExpires = Date.now() + 15 * 60 * 1000;

    await user.save();

    // Send verification email
    try {
      const transporter = createTransporter();

      const verificationURL =
        `${process.env.CLIENT_URL}/verify-email/${verificationToken}`;

      await transporter.sendMail({
        from: `"CyberShield Security" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: "Verify Your CyberShield Account",
        html: `
          <h2>Email Verification</h2>
          <p>Hello ${escapeHtml(user.name)},</p>
          <p>Thank you for registering with CyberShield.</p>
          <p>Please click the link below to verify your email address:</p>
          <a href="${escapeHtml(verificationURL)}">
            Verify My Email
          </a>
          <p>This link expires in 15 minutes.</p>
          <p>If you did not create this account, please ignore this email.</p>
          <p>CyberShield Security Team</p>
        `,
      });

      console.log("Verification email sent:", user.email);
    } catch (emailError) {
      console.error("Verification email failed:", emailError.message);

      return res.status(201).json({
        success: true,
        emailSent: false,
        message:
          "Account created, but verification email could not be sent. Please try again later.",
      });
    }

    return res.status(201).json({
      success: true,
      emailSent: true,
      message:
        "Registration successful. Please check your email to verify your account.",
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email or username already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Registration failed.",
    });
  }
};



const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;
    console.log("Received verification token:", token);
console.log("Token length:", token?.length);
    if (
      typeof token !== "string" ||
      !/^[a-f0-9]{64}$/i.test(token)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification link.",
      });
    }

    // Hash the incoming verification token
    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    // Find user and verify email atomically
    const user = await User.findOneAndUpdate(
      {
        emailVerificationToken: hashedToken,
        emailVerificationExpires: { $gt: new Date() },
        isEmailVerified: false,
      },
      {
        $set: {
          isEmailVerified: true,
          emailVerificationToken: null,
          emailVerificationExpires: null,
        },
      },
      {
        new: true,
      }
    );

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification link.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Email verified successfully. You can now login.",
    });
  } catch (error) {
    console.error("Email verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Email verification failed.",
    });
  }
};


// Login user
const login = async (req, res) => {
  try {
    const { email, password, token: twoFactorToken } = req.body;
    const deviceId = req.headers["x-device-id"];

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid email and password are required.",
      });
    }

    if (
      deviceId !== undefined &&
      (typeof deviceId !== "string" ||
        !deviceId.trim() ||
        deviceId.length > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid device ID.",
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email.",
      });
    }

    const user = await User.findOne({
      email: cleanEmail,
    }).select("+password +twoFactorSecret");
    console.log("LOGIN DEBUG:", {
  email: cleanEmail,
  userFound: !!user,
  isActive: user?.isActive,
  emailVerified: user?.isEmailVerified,
  passwordExists: !!user?.password,
});
    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!user.isEmailVerified) {
  return res.status(403).json({
    success: false,
    message: "Please verify your email before logging in.",
    emailVerified: false,
  });
}

    if (user.lockUntil && user.lockUntil > new Date()) {
      return res.status(423).json({
        success: false,
        message: "Account temporarily locked. Try again later.",
      });
    }

    console.log("PASSWORD DEBUG:", {
  passwordType: typeof password,
  passwordLength: password.length,
  hashType: typeof user.password,
  hashLength: user.password?.length,
  hashPrefix: user.password?.substring(0, 7),
});

    const isMatch = await bcrypt.compare(password, user.password);
    console.log("PASSWORD MATCH:", isMatch);
    if (!isMatch) {
      await recordFailedLogin(user._id);

      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Verify 2FA if enabled
    
// Verify 2FA if enabled
if (user.isTwoFactorEnabled) {
  // First request: Ask frontend for OTP
  if (!twoFactorToken) {
    return res.status(401).json({
      success: false,
      requiresTwoFactor: true,
      message: "Two-factor authentication code is required.",
    });
  }

  // Validate OTP format
  if (
    typeof twoFactorToken !== "string" ||
    !/^\d{6}$/.test(twoFactorToken)
  ) {
    await recordFailedLogin(user._id);

    return res.status(401).json({
      success: false,
      message: "Invalid two-factor authentication code.",
    });
  }

  if (!user.twoFactorSecret) {
    return res.status(401).json({
      success: false,
      message: "Two-factor authentication configuration error.",
    });
  }

  // Verify authenticator code
  const secret = decrypt(user.twoFactorSecret);

  const isValid = verifyTwoFactorCode(
    secret,
    twoFactorToken
  );

  if (!isValid) {
    await recordFailedLogin(user._id);

    return res.status(401).json({
      success: false,
      message: "Invalid two-factor authentication code.",
    });
  }
}


    // Check whether this is a new device
    const isNewDevice =
      Boolean(deviceId) &&
      !user.knownDevices.includes(deviceId);

    // Atomically reset failed attempts and update login information.
    // Recheck account status and lock status before issuing JWT.
    const now = new Date();

    const update = {
      $set: {
        failedLoginAttempts: 0,
        lockUntil: null,
        lastLogin: now,
      },
    };

    if (deviceId) {
      update.$addToSet = {
        knownDevices: deviceId,
      };
    }

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        isActive: true,
        $or: [
          { lockUntil: null },
          { lockUntil: { $exists: false } },
          { lockUntil: { $lte: now } },
        ],
      },
      update,
      { new: true }
    );

    if (!updatedUser) {
      return res.status(401).json({
        success: false,
        message: "Account unavailable or temporarily locked.",
      });
    }

    // Send new device login alert
    if (isNewDevice) {
      try {
        const transporter = createTransporter();

        await transporter.sendMail({
          from: `"CyberShield Security" <${process.env.EMAIL_USER}>`,
          to: updatedUser.email,
          subject: "New Device Login Alert - CyberShield",
          html: `
            <h2>New Device Login Detected</h2>
            <p>Hello ${escapeHtml(updatedUser.name)},</p>
            <p>Your CyberShield account was accessed from a new device.</p>
            <p><strong>Time:</strong> ${escapeHtml(now.toLocaleString())}</p>
            <p><strong>IP Address:</strong> ${escapeHtml(req.ip)}</p>
            <p><strong>Device:</strong> ${escapeHtml(
              req.headers["user-agent"] || "Unknown"
            )}</p>
            <p>If this wasn't you, please change your password immediately.</p>
            <p>CyberShield Security Team</p>
          `,
        });

        console.log("New device alert email sent.");
      } catch (emailError) {
        console.error("Device alert email failed:", emailError.message);
      }
    }

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const authToken = jwt.sign(
      { id: updatedUser._id, role: updatedUser.role },
      jwtSecret,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token: authToken,
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        username: updatedUser.username,
        email: updatedUser.email,
        role: updatedUser.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Login failed.",
    });
  }
};

// Forgot Password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      !isValidEmail(email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email.",
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const response = {
      success: true,
      message: "If the account exists, a reset link will be sent.",
    };

    const user = await User.findOne({
      email: cleanEmail,
    });

    if (!user) {
      return res.status(200).json(response);
    }

    if (!process.env.CLIENT_URL) {
      throw new Error("CLIENT_URL is not configured.");
    }

    const { resetToken, hashedToken } = generateResetToken();

    user.passwordResetToken = hashedToken;
    user.passwordResetExpires = Date.now() + 15 * 60 * 1000;

    await user.save();

    try {
      const transporter = createTransporter();

      const resetURL =
        `${process.env.CLIENT_URL}/reset-password/${encodeURIComponent(resetToken)}`;

      await transporter.sendMail({
        from: `"CyberShield Security" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: "CyberShield Password Reset",
        html: `
          <h2>Password Reset Request</h2>
          <p>Click the link below to reset your password.</p>
          <a href="${escapeHtml(resetURL)}">Reset Password</a>
          <p>This link expires in 15 minutes.</p>
          <p>If you did not request this, ignore this email.</p>
        `,
      });
    } catch (emailError) {
      // Remove unused token if email delivery fails
      await User.updateOne(
        {
          _id: user._id,
          passwordResetToken: hashedToken,
        },
        {
          $set: {
            passwordResetToken: null,
            passwordResetExpires: null,
          },
        }
      );

      console.error("Password reset email failed:", emailError.message);
    }

    return res.status(200).json(response);
  } catch (error) {
    console.error("Forgot password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to process password reset request.",
    });
  }
};

// Reset Password
const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (
      typeof token !== "string" ||
      !/^[a-f0-9]{64}$/i.test(token)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token.",
      });
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters and cannot exceed 72 bytes.",
      });
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const hashedPassword = await bcrypt.hash(password, 12);

    // Atomic token consumption: the same reset token cannot be used twice
    const user = await User.findOneAndUpdate(
      {
        passwordResetToken: hashedToken,
        passwordResetExpires: { $gt: Date.now() },
      },
      {
        $set: {
          password: hashedPassword,
          passwordResetToken: null,
          passwordResetExpires: null,
          passwordChangedAt: new Date(),
          failedLoginAttempts: 0,
          lockUntil: null,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Password reset successful. Please login.",
    });
  } catch (error) {
    console.error("Reset password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error.",
    });
  }
};


// Setup Two-Factor Authentication
const setupTwoFactor = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      "+twoFactorSecret"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email first.",
      });
    }

    if (user.isTwoFactorEnabled) {
      return res.status(400).json({
        success: false,
        message: "Two-factor authentication is already enabled.",
      });
    }

    const { secret, qrCode } = await generateTwoFactorSecret(
      user.email
    );

    // Store the secret in encrypted form
    user.twoFactorSecret = encrypt(secret);
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Scan this QR code with your authenticator app.",
      qrCode,
    });
  } catch (error) {
    console.error("2FA Setup Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to setup two-factor authentication.",
    });
  }
};


// Enable Two-Factor Authentication
const enableTwoFactor = async (req, res) => {
  try {
    const { token } = req.body;

    if (typeof token !== "string" || !/^\d{6}$/.test(token)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid 6-digit code.",
      });
    }

    const user = await User.findById(req.user._id).select(
      "+twoFactorSecret"
    );

    if (!user || !user.twoFactorSecret) {
      return res.status(400).json({
        success: false,
        message: "Please setup two-factor authentication first.",
      });
    }

    if (user.isTwoFactorEnabled) {
      return res.status(400).json({
        success: false,
        message: "Two-factor authentication is already enabled.",
      });
    }

    const secret = decrypt(user.twoFactorSecret);
    const isValid = verifyTwoFactorCode(secret, token);

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication code.",
      });
    }

    user.isTwoFactorEnabled = true;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Two-factor authentication enabled successfully.",
    });
  } catch (error) {
    console.error("2FA Enable Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to enable two-factor authentication.",
    });
  }
};


// Disable Two-Factor Authentication
const disableTwoFactor = async (req, res) => {
  try {
    const { password, token } = req.body;

    if (
      typeof password !== "string" ||
      typeof token !== "string" ||
      !/^\d{6}$/.test(token)
    ) {
      return res.status(400).json({
        success: false,
        message: "Password and valid 6-digit code are required.",
      });
    }

    const user = await User.findById(req.user._id).select(
      "+password +twoFactorSecret"
    );

    if (!user || !user.isTwoFactorEnabled || !user.twoFactorSecret) {
      return res.status(400).json({
        success: false,
        message: "Two-factor authentication is not enabled.",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Incorrect password.",
      });
    }

    const secret = decrypt(user.twoFactorSecret);
    const isTokenValid = verifyTwoFactorCode(secret, token);

    if (!isTokenValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication code.",
      });
    }

    user.isTwoFactorEnabled = false;
    user.twoFactorSecret = null;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Two-factor authentication disabled successfully.",
    });
  } catch (error) {
    console.error("2FA Disable Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to disable two-factor authentication.",
    });
  }
};


module.exports = {
  register,
  login,
  forgotPassword,
  resetPassword,
  verifyEmail,
  setupTwoFactor,
  enableTwoFactor,
  disableTwoFactor,
};
