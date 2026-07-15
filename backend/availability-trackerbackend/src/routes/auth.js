import { Router } from "express";
import { login, me } from "../controllers/authController.js";
import { authenticate } from "../middleware/auth.js";

export const authRoutes = Router();

// POST /api/auth/login — no public registration (data is pre-seeded)
authRoutes.post("/login", login);

// GET /api/auth/me — returns current user profile
authRoutes.get("/me", authenticate, me);
