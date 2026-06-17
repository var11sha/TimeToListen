import express from "express";
const router = express.Router();
import { signup, login, getProfile, updateProfile } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

router.post("/signup", signup);
router.post("/login", login);

// Profile management routes
router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);

export default router;
