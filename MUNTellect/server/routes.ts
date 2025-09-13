import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { insertResolutionSchema, insertCommitteeSchema } from "@shared/schema";
import multer from "multer";
import mammoth from "mammoth";
import { z } from "zod";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// WebSocket client management
const wsClients = new Map<string, WebSocket>();

function broadcastNotification(notification: any) {
  wsClients.forEach((ws, userId) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(notification));
    }
  });
}

export function registerRoutes(app: Express): Server {
  // Setup authentication routes
  setupAuth(app);

  // Committee routes
  app.get("/api/committees", async (req, res) => {
    try {
      const committees = await storage.getAllCommittees();
      res.json(committees);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch committees" });
    }
  });

  app.post("/api/committees", async (req, res) => {
    if (!req.isAuthenticated() || req.user?.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    try {
      const data = insertCommitteeSchema.parse(req.body);
      const committee = await storage.createCommittee(data);
      res.status(201).json(committee);
    } catch (error) {
      res.status(400).json({ message: "Invalid committee data" });
    }
  });

  app.get("/api/committees/:id/members", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }

    try {
      const members = await storage.getCommitteeMembers(req.params.id);
      res.json(members);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch committee members" });
    }
  });

  // Resolution routes
  app.get("/api/resolutions", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }

    try {
      const { committee, status } = req.query;
      let resolutions;

      if (req.user?.role === "admin") {
        resolutions = await storage.getAllResolutions();
      } else if (req.user?.role === "chair" && req.user.committeeId) {
        resolutions = await storage.getResolutionsByCommittee(
          req.user.committeeId, 
          status as string
        );
      } else if (req.user?.role === "delegate") {
        resolutions = await storage.getResolutionsBySubmitter(req.user.id);
      } else {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(resolutions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch resolutions" });
    }
  });

  app.get("/api/resolutions/:id", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }

    try {
      const resolution = await storage.getResolution(req.params.id);
      if (!resolution) {
        return res.status(404).json({ message: "Resolution not found" });
      }

      // Check access permissions
      const canAccess = 
        req.user?.role === "admin" ||
        (req.user?.role === "chair" && req.user.committeeId === resolution.committeeId) ||
        (req.user?.role === "delegate" && req.user.id === resolution.submitterId);

      if (!canAccess) {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(resolution);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch resolution" });
    }
  });

  app.post("/api/resolutions", upload.single('document'), async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (req.user?.role !== "delegate") {
      return res.status(403).json({ message: "Only delegates can submit resolutions" });
    }

    try {
      let content = req.body.content || "";
      let documentFileName = null;

      // Process uploaded .docx file
      if (req.file) {
        if (!req.file.originalname.endsWith('.docx')) {
          return res.status(400).json({ message: "Only .docx files are supported" });
        }

        try {
          const result = await mammoth.extractRawText({ buffer: req.file.buffer });
          content = result.value;
          documentFileName = req.file.originalname;
        } catch (mammothError) {
          return res.status(400).json({ message: "Failed to process document" });
        }
      }

      if (!content.trim()) {
        return res.status(400).json({ message: "Resolution content is required" });
      }

      const data = insertResolutionSchema.parse({
        title: req.body.title,
        submitterId: req.user.id,
        committeeId: req.user.committeeId || req.body.committeeId,
        content,
        isUrgent: req.body.isUrgent === 'true',
        documentFileName,
      });

      const resolution = await storage.createResolution(data);

      // Send real-time notification
      broadcastNotification({
        type: 'new_submission',
        resolutionId: resolution.id,
        title: resolution.title,
        submitter: req.user.username,
        committee: req.user.committeeId,
      });

      res.status(201).json(resolution);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid resolution data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create resolution" });
    }
  });

  app.patch("/api/resolutions/:id/review", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (req.user?.role !== "chair" && req.user?.role !== "admin") {
      return res.status(403).json({ message: "Chair or admin access required" });
    }

    try {
      const { status, comments } = req.body;
      const validStatuses = ["approved", "declined", "under_review", "modified"];
      
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }

      const resolution = await storage.getResolution(req.params.id);
      if (!resolution) {
        return res.status(404).json({ message: "Resolution not found" });
      }

      // Check committee access for chairs
      if (req.user.role === "chair" && req.user.committeeId !== resolution.committeeId) {
        return res.status(403).json({ message: "Can only review resolutions in your committee" });
      }

      const updatedResolution = await storage.updateResolutionStatus(
        req.params.id,
        status,
        comments
      );

      // Send real-time notification
      broadcastNotification({
        type: 'resolution_reviewed',
        resolutionId: resolution.id,
        title: resolution.title,
        status,
        submitterId: resolution.submitterId,
        reviewer: req.user.username,
      });

      res.json(updatedResolution);
    } catch (error) {
      res.status(500).json({ message: "Failed to update resolution" });
    }
  });

  // Dashboard stats
  app.get("/api/dashboard/stats", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }

    try {
      let resolutions;
      
      if (req.user?.role === "admin") {
        resolutions = await storage.getAllResolutions();
      } else if (req.user?.role === "chair" && req.user.committeeId) {
        resolutions = await storage.getResolutionsByCommittee(req.user.committeeId);
      } else if (req.user?.role === "delegate") {
        resolutions = await storage.getResolutionsBySubmitter(req.user.id);
      } else {
        return res.status(403).json({ message: "Access denied" });
      }

      const stats = {
        total: resolutions.length,
        pending: resolutions.filter(r => r.status === "pending").length,
        underReview: resolutions.filter(r => r.status === "under_review").length,
        approved: resolutions.filter(r => r.status === "approved").length,
        declined: resolutions.filter(r => r.status === "declined").length,
      };

      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket setup for real-time notifications
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws, req) => {
    // Extract user ID from session or token
    // For now, we'll use a simple approach
    let userId: string | null = null;

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === 'auth' && data.userId) {
          userId = data.userId;
          if (userId) {
            wsClients.set(userId, ws);
          }
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      if (userId) {
        wsClients.delete(userId);
      }
    });
  });

  return httpServer;
}
