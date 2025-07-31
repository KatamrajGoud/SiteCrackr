import {
  users,
  websiteTests,
  testIssues,
  bugReports,
  type User,
  type UpsertUser,
  type InsertWebsiteTest,
  type WebsiteTest,
  type WebsiteTestWithIssues,
  type InsertTestIssue,
  type TestIssue,
  type InsertBugReport,
  type BugReport,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, count } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Website test operations
  createWebsiteTest(test: InsertWebsiteTest): Promise<WebsiteTest>;
  getWebsiteTest(id: string): Promise<WebsiteTest | undefined>;
  getWebsiteTestWithIssues(id: string): Promise<WebsiteTestWithIssues | undefined>;
  updateWebsiteTest(id: string, updates: Partial<WebsiteTest>): Promise<WebsiteTest>;
  getUserWebsiteTests(userId: string, limit?: number): Promise<WebsiteTest[]>;
  
  // Test issues operations
  createTestIssue(issue: InsertTestIssue): Promise<TestIssue>;
  getTestIssues(testId: string): Promise<TestIssue[]>;
  updateTestIssue(id: string, updates: Partial<TestIssue>): Promise<TestIssue>;
  
  // Bug report operations
  createBugReport(report: InsertBugReport): Promise<BugReport>;
  getUserBugReports(userId: string): Promise<BugReport[]>;
  updateBugReport(id: string, updates: Partial<BugReport>): Promise<BugReport>;
  
  // Statistics
  getUserTestStats(userId: string): Promise<{
    testsRun: number;
    issuesFound: number;
    issuesFixed: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Website test operations
  async createWebsiteTest(test: InsertWebsiteTest): Promise<WebsiteTest> {
    const [createdTest] = await db
      .insert(websiteTests)
      .values(test)
      .returning();
    return createdTest;
  }

  async getWebsiteTest(id: string): Promise<WebsiteTest | undefined> {
    const [test] = await db
      .select()
      .from(websiteTests)
      .where(eq(websiteTests.id, id));
    return test;
  }

  async getWebsiteTestWithIssues(id: string): Promise<WebsiteTestWithIssues | undefined> {
    const [test] = await db
      .select()
      .from(websiteTests)
      .where(eq(websiteTests.id, id));
    
    if (!test) return undefined;

    const issues = await this.getTestIssues(id);
    return { ...test, issues };
  }

  async updateWebsiteTest(id: string, updates: Partial<WebsiteTest>): Promise<WebsiteTest> {
    const [updatedTest] = await db
      .update(websiteTests)
      .set(updates)
      .where(eq(websiteTests.id, id))
      .returning();
    return updatedTest;
  }

  async getUserWebsiteTests(userId: string, limit = 10): Promise<WebsiteTest[]> {
    return await db
      .select()
      .from(websiteTests)
      .where(eq(websiteTests.userId, userId))
      .orderBy(desc(websiteTests.createdAt))
      .limit(limit);
  }

  // Test issues operations
  async createTestIssue(issue: InsertTestIssue): Promise<TestIssue> {
    const [createdIssue] = await db
      .insert(testIssues)
      .values(issue)
      .returning();
    return createdIssue;
  }

  async getTestIssues(testId: string): Promise<TestIssue[]> {
    return await db
      .select()
      .from(testIssues)
      .where(eq(testIssues.testId, testId))
      .orderBy(desc(testIssues.createdAt));
  }

  async updateTestIssue(id: string, updates: Partial<TestIssue>): Promise<TestIssue> {
    const [updatedIssue] = await db
      .update(testIssues)
      .set(updates)
      .where(eq(testIssues.id, id))
      .returning();
    return updatedIssue;
  }

  // Bug report operations
  async createBugReport(report: InsertBugReport): Promise<BugReport> {
    const [createdReport] = await db
      .insert(bugReports)
      .values(report)
      .returning();
    return createdReport;
  }

  async getUserBugReports(userId: string): Promise<BugReport[]> {
    return await db
      .select()
      .from(bugReports)
      .where(eq(bugReports.userId, userId))
      .orderBy(desc(bugReports.createdAt));
  }

  async updateBugReport(id: string, updates: Partial<BugReport>): Promise<BugReport> {
    const [updatedReport] = await db
      .update(bugReports)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(bugReports.id, id))
      .returning();
    return updatedReport;
  }

  // Statistics
  async getUserTestStats(userId: string): Promise<{
    testsRun: number;
    issuesFound: number;
    issuesFixed: number;
  }> {
    const [testsCount] = await db
      .select({ count: count() })
      .from(websiteTests)
      .where(eq(websiteTests.userId, userId));

    const [issuesCount] = await db
      .select({ count: count() })
      .from(testIssues)
      .innerJoin(websiteTests, eq(testIssues.testId, websiteTests.id))
      .where(eq(websiteTests.userId, userId));

    const [fixedIssuesCount] = await db
      .select({ count: count() })
      .from(testIssues)
      .innerJoin(websiteTests, eq(testIssues.testId, websiteTests.id))
      .where(and(
        eq(websiteTests.userId, userId),
        eq(testIssues.isFixed, true)
      ));

    return {
      testsRun: testsCount.count,
      issuesFound: issuesCount.count,
      issuesFixed: fixedIssuesCount.count,
    };
  }
}

export const storage = new DatabaseStorage();
