import { Router } from "express";
import { body } from "express-validator";
import * as authController from "../controllers/auth.controller";
import { runValidation } from "../middleware/validation.middleware";

const router = Router();

// POST /api/auth/signup - User registration (FR1, NFR4)
router.post(
  "/signup",
  runValidation([
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("email").isEmail().withMessage("Valid email is required"),
    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters")
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage("Password must contain uppercase, lowercase, and number"),
    body("enable2FA").optional().isBoolean(),
  ]),
  authController.signup
);

// POST /api/auth/login - User login (FR1)
router.post(
  "/login",
  runValidation([
    body("email").isEmail().withMessage("Valid email is required"),
    body("password").notEmpty().withMessage("Password is required"),
  ]),
  authController.login
);

// POST /api/auth/logout - User logout (FR1)
router.post("/logout", authController.logout);

// POST /api/auth/forgot-password - Request password reset (NFR2)
router.post(
  "/forgot-password",
  runValidation([
    body("email").isEmail().withMessage("Valid email is required"),
  ]),
  authController.forgotPassword
);

// POST /api/auth/reset-password - Reset password with code (NFR2)
router.post(
  "/reset-password",
  runValidation([
    body("email").isEmail().withMessage("Valid email is required"),
    body("code")
      .isLength({ min: 6, max: 6 })
      .withMessage("Code must be 6 digits"),
    body("newPassword")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters"),
  ]),
  authController.resetPassword
);

export default router;
