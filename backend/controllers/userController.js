const getProfile = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      message: "Protected profile accessed successfully",
      user: {
        id: req.user._id,
        name: req.user.name,
        username: req.user.username,
        email: req.user.email,
        role: req.user.role,

        // Security information
        isEmailVerified: req.user.isEmailVerified,
        isTwoFactorEnabled: req.user.isTwoFactorEnabled,
        isActive: req.user.isActive,
        createdAt: req.user.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not fetch profile",
    });
  }
};

module.exports = { getProfile };