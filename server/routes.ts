import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertWebsiteTestSchema, insertBugReportSchema } from "@shared/schema";
import { analyzeWebsite } from "./services/websiteAnalyzer";
import { generateAISuggestions } from "./services/aiAnalyzer";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Website test routes
  app.post('/api/tests', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const testData = insertWebsiteTestSchema.parse({
        ...req.body,
        userId,
      });

      const test = await storage.createWebsiteTest(testData);
      
      // Start analysis asynchronously
      analyzeWebsite(test.id, test.url, test.testType).catch(error => {
        console.error(`Analysis failed for test ${test.id}:`, error);
      });

      res.json(test);
    } catch (error) {
      console.error("Error creating test:", error);
      res.status(400).json({ message: "Failed to create test" });
    }
  });

  app.get('/api/tests/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const testId = req.params.id;
      
      const test = await storage.getWebsiteTestWithIssues(testId);
      if (!test || test.userId !== userId) {
        return res.status(404).json({ message: "Test not found" });
      }

      res.json(test);
    } catch (error) {
      console.error("Error fetching test:", error);
      res.status(500).json({ message: "Failed to fetch test" });
    }
  });

  app.get('/api/tests', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = parseInt(req.query.limit as string) || 10;
      
      const tests = await storage.getUserWebsiteTests(userId, limit);
      res.json(tests);
    } catch (error) {
      console.error("Error fetching tests:", error);
      res.status(500).json({ message: "Failed to fetch tests" });
    }
  });

  // AI suggestion route
  app.post('/api/tests/:id/ai-analysis', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const testId = req.params.id;
      
      const test = await storage.getWebsiteTestWithIssues(testId);
      if (!test || test.userId !== userId) {
        return res.status(404).json({ message: "Test not found" });
      }

      const aiAnalysis = await generateAISuggestions(test);
      res.json({ analysis: aiAnalysis });
    } catch (error) {
      console.error("Error generating AI analysis:", error);
      res.status(500).json({ message: "Failed to generate AI analysis" });
    }
  });

  // Bug report routes
  app.post('/api/bug-reports', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const reportData = insertBugReportSchema.parse({
        ...req.body,
        userId,
      });

      const report = await storage.createBugReport(reportData);
      res.json(report);
    } catch (error) {
      console.error("Error creating bug report:", error);
      res.status(400).json({ message: "Failed to create bug report" });
    }
  });

  app.get('/api/bug-reports', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const reports = await storage.getUserBugReports(userId);
      res.json(reports);
    } catch (error) {
      console.error("Error fetching bug reports:", error);
      res.status(500).json({ message: "Failed to fetch bug reports" });
    }
  });

  // Statistics route
  app.get('/api/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getUserTestStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
