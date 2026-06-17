// app.js — handles middleware, DB connection, and routes

import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import spotifyRoute from "./routes/SpotifyRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";


// Initialize express
const app = express();
// Middleware
app.use(cors());
app.use(express.json());

// Connect to database
connectDB();

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/event", eventRoutes);
app.use("/api/spotify", spotifyRoute);
app.use("/api/ai", aiRoutes);
app.use("/api/analytics", analyticsRoutes);
console.log("✅ [App] Spotify, AI, and Analytics routes loaded");


// Default route
app.get("/", (req, res) => {
  res.send("🎵 Time To Listen backend is running smoothly!");
});

export default app;
