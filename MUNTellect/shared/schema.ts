import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull(), // "admin", "chair", "delegate"
  committeeId: varchar("committee_id"),
  country: text("country"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const committees = pgTable("committees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const resolutions = pgTable("resolutions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  submitterId: varchar("submitter_id").notNull(),
  committeeId: varchar("committee_id").notNull(),
  content: text("content").notNull(),
  status: text("status").notNull().default("pending"), // "pending", "under_review", "approved", "declined", "modified"
  chairComments: text("chair_comments"),
  isUrgent: boolean("is_urgent").default(false),
  documentFileName: text("document_file_name"),
  submittedAt: timestamp("submitted_at").defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  committee: one(committees, {
    fields: [users.committeeId],
    references: [committees.id],
  }),
  resolutions: many(resolutions),
}));

export const committeesRelations = relations(committees, ({ many }) => ({
  members: many(users),
  resolutions: many(resolutions),
}));

export const resolutionsRelations = relations(resolutions, ({ one }) => ({
  submitter: one(users, {
    fields: [resolutions.submitterId],
    references: [users.id],
  }),
  committee: one(committees, {
    fields: [resolutions.committeeId],
    references: [committees.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertCommitteeSchema = createInsertSchema(committees).omit({
  id: true,
  createdAt: true,
});

export const insertResolutionSchema = createInsertSchema(resolutions).omit({
  id: true,
  submittedAt: true,
  reviewedAt: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertCommittee = z.infer<typeof insertCommitteeSchema>;
export type Committee = typeof committees.$inferSelect;
export type InsertResolution = z.infer<typeof insertResolutionSchema>;
export type Resolution = typeof resolutions.$inferSelect;

// Extended types for API responses
export type ResolutionWithDetails = Resolution & {
  submitter: Pick<User, 'id' | 'username' | 'country'>;
  committee: Pick<Committee, 'id' | 'name'>;
};

export type UserWithCommittee = User & {
  committee?: Pick<Committee, 'id' | 'name'> | null;
};
