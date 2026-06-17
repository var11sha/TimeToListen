import express from "express";
import { getAnalytics, trackPlay } from "../controllers/analyticsController.js";

const router = express.Router();

// Get aggregated Weekly Wrapped metrics
router.get("/", getAnalytics);

// Post a playback event to save in DB
router.post("/track", trackPlay);

export default router;
