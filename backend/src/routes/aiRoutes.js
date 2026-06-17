// routes/aiRoutes.js
import express from "express";
import { handleAIChat } from "../controllers/aiController.js";

const router = express.Router();

// POST /api/ai/chat
router.post("/chat", handleAIChat);

console.log("✅ [AIRoutes] Chat route registered");

export default router;
