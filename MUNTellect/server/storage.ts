import { 
  users, committees, resolutions,
  type User, type InsertUser, 
  type Committee, type InsertCommittee,
  type Resolution, type InsertResolution,
  type ResolutionWithDetails, type UserWithCommittee
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // User methods
  getUser(id: string): Promise<UserWithCommittee | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Committee methods
  getCommittee(id: string): Promise<Committee | undefined>;
  getAllCommittees(): Promise<Committee[]>;
  createCommittee(committee: InsertCommittee): Promise<Committee>;
  getCommitteeMembers(committeeId: string): Promise<UserWithCommittee[]>;
  
  // Resolution methods
  getResolution(id: string): Promise<ResolutionWithDetails | undefined>;
  getResolutionsByCommittee(committeeId: string, status?: string): Promise<ResolutionWithDetails[]>;
  getResolutionsBySubmitter(submitterId: string): Promise<ResolutionWithDetails[]>;
  getAllResolutions(): Promise<ResolutionWithDetails[]>;
  createResolution(resolution: InsertResolution): Promise<Resolution>;
  updateResolutionStatus(id: string, status: string, chairComments?: string): Promise<Resolution | undefined>;
  
  sessionStore: any;
}

export class DatabaseStorage implements IStorage {
  sessionStore: any;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    });
  }

  async getUser(id: string): Promise<UserWithCommittee | undefined> {
    const [user] = await db
      .select({
        id: users.id,
        username: users.username,
        password: users.password,
        email: users.email,
        role: users.role,
        committeeId: users.committeeId,
        country: users.country,
        createdAt: users.createdAt,
        committee: {
          id: committees.id,
          name: committees.name,
        }
      })
      .from(users)
      .leftJoin(committees, eq(users.committeeId, committees.id))
      .where(eq(users.id, id));
    
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getCommittee(id: string): Promise<Committee | undefined> {
    const [committee] = await db.select().from(committees).where(eq(committees.id, id));
    return committee || undefined;
  }

  async getAllCommittees(): Promise<Committee[]> {
    return await db.select().from(committees).orderBy(committees.name);
  }

  async createCommittee(insertCommittee: InsertCommittee): Promise<Committee> {
    const [committee] = await db
      .insert(committees)
      .values(insertCommittee)
      .returning();
    return committee;
  }

  async getCommitteeMembers(committeeId: string): Promise<UserWithCommittee[]> {
    return await db
      .select({
        id: users.id,
        username: users.username,
        password: users.password,
        email: users.email,
        role: users.role,
        committeeId: users.committeeId,
        country: users.country,
        createdAt: users.createdAt,
        committee: {
          id: committees.id,
          name: committees.name,
        }
      })
      .from(users)
      .leftJoin(committees, eq(users.committeeId, committees.id))
      .where(eq(users.committeeId, committeeId));
  }

  async getResolution(id: string): Promise<ResolutionWithDetails | undefined> {
    const [resolution] = await db
      .select({
        id: resolutions.id,
        title: resolutions.title,
        submitterId: resolutions.submitterId,
        committeeId: resolutions.committeeId,
        content: resolutions.content,
        status: resolutions.status,
        chairComments: resolutions.chairComments,
        isUrgent: resolutions.isUrgent,
        documentFileName: resolutions.documentFileName,
        submittedAt: resolutions.submittedAt,
        reviewedAt: resolutions.reviewedAt,
        submitter: {
          id: users.id,
          username: users.username,
          country: users.country,
        },
        committee: {
          id: committees.id,
          name: committees.name,
        }
      })
      .from(resolutions)
      .innerJoin(users, eq(resolutions.submitterId, users.id))
      .innerJoin(committees, eq(resolutions.committeeId, committees.id))
      .where(eq(resolutions.id, id));
    
    return resolution || undefined;
  }

  async getResolutionsByCommittee(committeeId: string, status?: string): Promise<ResolutionWithDetails[]> {
    let query = db
      .select({
        id: resolutions.id,
        title: resolutions.title,
        submitterId: resolutions.submitterId,
        committeeId: resolutions.committeeId,
        content: resolutions.content,
        status: resolutions.status,
        chairComments: resolutions.chairComments,
        isUrgent: resolutions.isUrgent,
        documentFileName: resolutions.documentFileName,
        submittedAt: resolutions.submittedAt,
        reviewedAt: resolutions.reviewedAt,
        submitter: {
          id: users.id,
          username: users.username,
          country: users.country,
        },
        committee: {
          id: committees.id,
          name: committees.name,
        }
      })
      .from(resolutions)
      .innerJoin(users, eq(resolutions.submitterId, users.id))
      .innerJoin(committees, eq(resolutions.committeeId, committees.id));

    if (status) {
      return await query.where(and(eq(resolutions.committeeId, committeeId), eq(resolutions.status, status))).orderBy(desc(resolutions.submittedAt));
    } else {
      return await query.where(eq(resolutions.committeeId, committeeId)).orderBy(desc(resolutions.submittedAt));
    }

  }

  async getResolutionsBySubmitter(submitterId: string): Promise<ResolutionWithDetails[]> {
    return await db
      .select({
        id: resolutions.id,
        title: resolutions.title,
        submitterId: resolutions.submitterId,
        committeeId: resolutions.committeeId,
        content: resolutions.content,
        status: resolutions.status,
        chairComments: resolutions.chairComments,
        isUrgent: resolutions.isUrgent,
        documentFileName: resolutions.documentFileName,
        submittedAt: resolutions.submittedAt,
        reviewedAt: resolutions.reviewedAt,
        submitter: {
          id: users.id,
          username: users.username,
          country: users.country,
        },
        committee: {
          id: committees.id,
          name: committees.name,
        }
      })
      .from(resolutions)
      .innerJoin(users, eq(resolutions.submitterId, users.id))
      .innerJoin(committees, eq(resolutions.committeeId, committees.id))
      .where(eq(resolutions.submitterId, submitterId))
      .orderBy(desc(resolutions.submittedAt));
  }

  async getAllResolutions(): Promise<ResolutionWithDetails[]> {
    return await db
      .select({
        id: resolutions.id,
        title: resolutions.title,
        submitterId: resolutions.submitterId,
        committeeId: resolutions.committeeId,
        content: resolutions.content,
        status: resolutions.status,
        chairComments: resolutions.chairComments,
        isUrgent: resolutions.isUrgent,
        documentFileName: resolutions.documentFileName,
        submittedAt: resolutions.submittedAt,
        reviewedAt: resolutions.reviewedAt,
        submitter: {
          id: users.id,
          username: users.username,
          country: users.country,
        },
        committee: {
          id: committees.id,
          name: committees.name,
        }
      })
      .from(resolutions)
      .innerJoin(users, eq(resolutions.submitterId, users.id))
      .innerJoin(committees, eq(resolutions.committeeId, committees.id))
      .orderBy(desc(resolutions.submittedAt));
  }

  async createResolution(insertResolution: InsertResolution): Promise<Resolution> {
    const [resolution] = await db
      .insert(resolutions)
      .values(insertResolution)
      .returning();
    return resolution;
  }

  async updateResolutionStatus(id: string, status: string, chairComments?: string): Promise<Resolution | undefined> {
    const [resolution] = await db
      .update(resolutions)
      .set({ 
        status, 
        chairComments,
        reviewedAt: sql`NOW()`
      })
      .where(eq(resolutions.id, id))
      .returning();
    return resolution || undefined;
  }
}

export const storage = new DatabaseStorage();
