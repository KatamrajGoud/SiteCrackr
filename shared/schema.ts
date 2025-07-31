import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  decimal,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Website tests table
export const websiteTests = pgTable("website_tests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  url: text("url").notNull(),
  testType: varchar("test_type").notNull(), // 'basic', 'comprehensive', 'accessibility'
  status: varchar("status").notNull().default('pending'), // 'pending', 'running', 'completed', 'failed'
  overallScore: integer("overall_score"),
  issuesFound: integer("issues_found").default(0),
  loadTime: decimal("load_time", { precision: 10, scale: 3 }),
  pagesScanned: integer("pages_scanned").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Test issues table
export const testIssues = pgTable("test_issues", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  testId: varchar("test_id").notNull().references(() => websiteTests.id),
  category: varchar("category").notNull(), // 'broken-link', 'performance', 'accessibility', 'seo'
  severity: varchar("severity").notNull(), // 'low', 'medium', 'high', 'critical'
  title: text("title").notNull(),
  description: text("description").notNull(),
  location: text("location"), // URL or selector where issue was found
  aiSuggestion: text("ai_suggestion"),
  isFixed: boolean("is_fixed").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Bug reports table
export const bugReports = pgTable("bug_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  testId: varchar("test_id").notNull().references(() => websiteTests.id),
  issueId: varchar("issue_id").references(() => testIssues.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  summary: text("summary").notNull(),
  description: text("description").notNull(),
  priority: varchar("priority").notNull().default('medium'),
  category: varchar("category").notNull(),
  status: varchar("status").notNull().default('open'), // 'open', 'in-progress', 'resolved'
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  websiteTests: many(websiteTests),
  bugReports: many(bugReports),
}));

export const websiteTestsRelations = relations(websiteTests, ({ one, many }) => ({
  user: one(users, {
    fields: [websiteTests.userId],
    references: [users.id],
  }),
  issues: many(testIssues),
  bugReports: many(bugReports),
}));

export const testIssuesRelations = relations(testIssues, ({ one, many }) => ({
  test: one(websiteTests, {
    fields: [testIssues.testId],
    references: [websiteTests.id],
  }),
  bugReports: many(bugReports),
}));

export const bugReportsRelations = relations(bugReports, ({ one }) => ({
  user: one(users, {
    fields: [bugReports.userId],
    references: [users.id],
  }),
  test: one(websiteTests, {
    fields: [bugReports.testId],
    references: [websiteTests.id],
  }),
  issue: one(testIssues, {
    fields: [bugReports.issueId],
    references: [testIssues.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWebsiteTestSchema = createInsertSchema(websiteTests).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export const insertTestIssueSchema = createInsertSchema(testIssues).omit({
  id: true,
  createdAt: true,
});

export const insertBugReportSchema = createInsertSchema(bugReports).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertWebsiteTest = z.infer<typeof insertWebsiteTestSchema>;
export type WebsiteTest = typeof websiteTests.$inferSelect;
export type InsertTestIssue = z.infer<typeof insertTestIssueSchema>;
export type TestIssue = typeof testIssues.$inferSelect;
export type InsertBugReport = z.infer<typeof insertBugReportSchema>;
export type BugReport = typeof bugReports.$inferSelect;

// Extended types for API responses
export type WebsiteTestWithIssues = WebsiteTest & {
  issues: TestIssue[];
};

export type TestIssueWithAI = TestIssue & {
  expanded?: boolean;
};
