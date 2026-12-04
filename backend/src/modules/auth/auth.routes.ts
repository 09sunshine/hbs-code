import { Router } from "express";
import { AuthController } from "./auth.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { authLimiter } from "../../middleware/rate-limiter.middleware.js";

export const authRouter = Router();

// Rate limit authentication operations
authRouter.use(authLimiter);

// Native Real Authentication Endpoints (Support both Better Auth style & REST standard paths)
authRouter.post("/sign-up/email", AuthController.signUp);
authRouter.post("/register", AuthController.signUp);
authRouter.post("/sign-in/email", AuthController.signIn);
authRouter.post("/login", AuthController.signIn);
authRouter.post("/sign-out", AuthController.signOut);
authRouter.post("/logout", AuthController.signOut);

// Google OAuth Endpoints
authRouter.get("/google", AuthController.googleRedirect);
authRouter.get("/google/callback", AuthController.googleCallback);
authRouter.get("/callback/google", AuthController.googleCallback);
authRouter.get("/oauth/google", AuthController.googleRedirect);
authRouter.get("/oauth/google/callback", AuthController.googleCallback);
authRouter.post("/google/token", AuthController.googleTokenAuth);

// Current authenticated user profile
authRouter.get("/me", authenticate, AuthController.getMe);
