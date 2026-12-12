const crypto = require("crypto");

// Generate secure random token
const generateResetToken = () => {
  const resetToken = crypto.randomBytes(32).toString("hex");

  // Store only hashed token in database
  const hashedToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  return {
    resetToken,
    hashedToken,
  };
};

module.exports = { generateResetToken };