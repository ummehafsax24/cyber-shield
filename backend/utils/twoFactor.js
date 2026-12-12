const speakeasy = require("speakeasy");
const QRCode = require("qrcode");

const generateTwoFactorSecret = async (username) => {
  const secret = speakeasy.generateSecret({
    name: `CyberShield (${username})`,
    length: 20,
  });

  const qrCode = await QRCode.toDataURL(secret.otpauth_url);

  return {
    secret: secret.base32,
    qrCode,
  };
};

const verifyTwoFactorCode = (secret, token) => {
  return speakeasy.totp.verify({
    secret,
    encoding: "base32",
    token,
    window: 1,
  });
};

module.exports = {
  generateTwoFactorSecret,
  verifyTwoFactorCode,
};