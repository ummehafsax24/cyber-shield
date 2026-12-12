
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const { sanitizeInput } = require("./middleware/securityMiddleware");
const twoFactorRoutes = require("./routes/twoFactorRoutes");
const adminRoutes = require("./routes/adminRoutes");


const app = express();

app.use(helmet());


app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "x-device-id"],
  })
);


app.use(express.json({ limit: "10kb" }));

app.use(sanitizeInput);

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/2fa", twoFactorRoutes);
app.use("/api/admin", adminRoutes);



app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "CyberShield API is running!",
  });
});

const startServer = async () => {
  await connectDB();

  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`CyberShield server running on port ${PORT}`);
  });
};

startServer();
