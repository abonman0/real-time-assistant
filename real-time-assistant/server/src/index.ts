import express, { Application } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";

// Import routes
import authRoutes from "./routes/auth.routes";
import userRoutes from "./routes/user.routes";
import practiceRoutes from "./routes/practice.routes";
import practiceModulesRoutes from "./routes/practice-modules.routes";
import conversationRoutes from "./routes/conversation.routes";
import analysisRoutes from "./routes/analysis.routes";
import feedbackRoutes from "./routes/feedback.routes";
import exercisesRoutes from "./routes/exercises.routes";
import testsRoutes from "./routes/tests.routes";
import vocabularyRoutes from "./routes/vocabulary.routes";
import performanceRoutes from "./routes/performance.routes";
import reportsRoutes from "./routes/reports.routes";
import settingsRoutes from "./routes/settings.routes";

// Load environment variables
dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(
  cors({
    origin: "*",
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check
app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Real-Time Speaking Partner API is running",
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/practice-modes", practiceRoutes);
app.use("/api/practice-modules", practiceModulesRoutes);
app.use("/api/conversation", conversationRoutes);
app.use("/api/analysis", analysisRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/exercises", exercisesRoutes);
app.use("/api/tests", testsRoutes);
app.use("/api/vocabulary", vocabularyRoutes);
app.use("/api/performance", performanceRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/settings", settingsRoutes);

// Error handlers (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Server is running on port ${PORT}`);
  console.log(`📍 API URL: http://localhost:${PORT}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
  console.log(`\n⚙️  Environment: ${process.env.NODE_ENV || "development"}`);
  console.log("✨ Ready to accept requests\n");
});

export default app;
