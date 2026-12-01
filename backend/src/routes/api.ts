import { Router } from "express";
import { z } from "zod";
import {
  createSession,
  destroySession,
  getSessionUser,
  hashPassword,
  verifyPassword,
} from "../lib/auth.js";
import { prisma } from "../lib/db.js";
import { analyzeCareerFit, mockInterviewReply } from "../lib/groq.js";
import { discoverJobsForCv } from "../lib/jobs.js";

export const api = Router();

api.get("/health", (_req, res) => {
  res.json({ ok: true, service: "job-finder-backend" });
});

api.get("/health/db", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const hasAuthSecret = Boolean(process.env.AUTH_SECRET);
    const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);
    return res.json({
      ok: true,
      hasAuthSecret,
      hasDatabaseUrl,
      databaseHost: process.env.DATABASE_URL?.split("@")[1]?.split("/")[0] || null,
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      hasAuthSecret: Boolean(process.env.AUTH_SECRET),
      hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
      error: error instanceof Error ? error.message : String(error),
    });
  }
});

api.post("/auth/register", async (req, res) => {
  try {
    const body = z
      .object({
        name: z.string().min(2).max(60),
        email: z.string().email(),
        password: z.string().min(6).max(72),
      })
      .parse(req.body);

    const existing = await prisma.user.findUnique({
      where: { email: body.email.toLowerCase() },
    });
    if (existing) {
      return res.status(409).json({ error: "An account with that email already exists." });
    }

    const user = await prisma.user.create({
      data: {
        name: body.name.trim(),
        email: body.email.toLowerCase(),
        passwordHash: await hashPassword(body.password),
      },
    });

    await createSession(res, user.id);
    return res.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input." });
    }
    console.error("register failed:", error);
    return res.status(500).json({
      error: "Registration failed.",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

api.post("/auth/login", async (req, res) => {
  try {
    const body = z
      .object({
        email: z.string().email(),
        password: z.string().min(1),
      })
      .parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email: body.email.toLowerCase() },
    });

    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    await createSession(res, user.id);
    return res.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input." });
    }
    console.error("login failed:", error);
    return res.status(500).json({
      error: "Login failed.",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

api.post("/auth/logout", async (_req, res) => {
  destroySession(res);
  return res.json({ ok: true });
});

api.get("/auth/me", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  return res.json({ user });
});

api.get("/profile", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  const full = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, name: true, email: true, profileCv: true },
  });
  return res.json({ user: full });
});

api.put("/profile", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  try {
    const body = z.object({ profileCv: z.string().min(40).max(20000) }).parse(req.body);
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { profileCv: body.profileCv },
      select: { id: true, name: true, email: true, profileCv: true },
    });
    return res.json({ user: updated });
  } catch {
    return res.status(400).json({ error: "Paste a fuller CV/profile (40+ characters)." });
  }
});

api.get("/applications", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  const applications = await prisma.application.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
  });
  return res.json({ applications });
});

api.get("/applications/:id", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  const application = await prisma.application.findFirst({
    where: { id: req.params.id, userId: user.id },
  });
  if (!application) return res.status(404).json({ error: "Not found" });
  return res.json({
    application: {
      ...application,
      strengths: JSON.parse(application.strengths || "[]"),
      gaps: JSON.parse(application.gaps || "[]"),
      cvBullets: JSON.parse(application.cvBullets || "[]"),
      interviewQs: JSON.parse(application.interviewQs || "[]"),
      roadmap: JSON.parse(application.roadmap || "[]"),
    },
  });
});

api.patch("/applications/:id", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  try {
    const body = z
      .object({
        status: z.enum(["researching", "applied", "interview", "offer", "rejected"]),
      })
      .parse(req.body);
    const existing = await prisma.application.findFirst({
      where: { id: req.params.id, userId: user.id },
    });
    if (!existing) return res.status(404).json({ error: "Not found" });
    const application = await prisma.application.update({
      where: { id: req.params.id },
      data: { status: body.status },
    });
    return res.json({ application });
  } catch {
    return res.status(400).json({ error: "Invalid status." });
  }
});

api.post("/analyze", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  try {
    const body = z
      .object({
        company: z.string().min(1).max(120),
        role: z.string().min(1).max(120),
        jobText: z.string().min(40).max(20000),
        cvText: z.string().min(40).max(20000),
      })
      .parse(req.body);
    const analysis = await analyzeCareerFit(body);
    const application = await prisma.application.create({
      data: {
        userId: user.id,
        company: body.company.trim(),
        role: body.role.trim(),
        jobText: body.jobText,
        cvText: body.cvText,
        status: "researching",
        matchScore: analysis.matchScore,
        summary: analysis.summary,
        strengths: JSON.stringify(analysis.strengths),
        gaps: JSON.stringify(analysis.gaps),
        coverLetter: analysis.coverLetter,
        cvBullets: JSON.stringify(analysis.cvBullets),
        interviewQs: JSON.stringify(analysis.interviewQs),
        roadmap: JSON.stringify(analysis.roadmap),
      },
    });
    return res.json({ applicationId: application.id, analysis });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: "Paste a fuller job description and CV (40+ characters each).",
      });
    }
    const message = error instanceof Error ? error.message : "Analysis failed.";
    return res.status(500).json({ error: message });
  }
});

api.post("/jobs/discover", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  try {
    const full = await prisma.user.findUnique({
      where: { id: user.id },
      select: { profileCv: true },
    });
    let cvText = full?.profileCv?.trim() || "";
    if (!cvText) {
      const latest = await prisma.application.findFirst({
        where: { userId: user.id },
        orderBy: { updatedAt: "desc" },
        select: { cvText: true },
      });
      cvText = latest?.cvText?.trim() || "";
    }
    if (cvText.length < 40) {
      return res.status(400).json({
        error: "Add your profile CV first so Stride can match jobs.json listings to you.",
      });
    }
    const result = await discoverJobsForCv(cvText);
    return res.json({ ...result, usedCvPreview: cvText.slice(0, 180) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Job discovery failed.";
    return res.status(500).json({ error: message });
  }
});

api.post("/jobs/import", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  try {
    const body = z
      .object({
        company: z.string().min(1).max(160),
        role: z.string().min(1).max(160),
        jobText: z.string().min(40).max(20000),
        source: z.string().min(1).max(80).default("manual"),
        sourceUrl: z.string().max(500).default(""),
        matchScoreHint: z.number().int().min(0).max(100).optional(),
        reason: z.string().max(500).optional(),
        runFullAnalysis: z.boolean().default(true),
      })
      .parse(req.body);

    const full = await prisma.user.findUnique({
      where: { id: user.id },
      select: { profileCv: true },
    });
    let cvText = full?.profileCv?.trim() || "";
    if (!cvText) {
      const latest = await prisma.application.findFirst({
        where: { userId: user.id },
        orderBy: { updatedAt: "desc" },
        select: { cvText: true },
      });
      cvText = latest?.cvText?.trim() || "";
    }
    if (cvText.length < 40) {
      return res.status(400).json({ error: "Save a profile CV before importing jobs." });
    }

    let analysis = {
      matchScore: body.matchScoreHint ?? 0,
      summary: body.reason || "Imported from jobs.json discovery.",
      strengths: [] as string[],
      gaps: [] as string[],
      coverLetter: "",
      cvBullets: [] as string[],
      interviewQs: [] as string[],
      roadmap: [] as string[],
    };

    if (body.runFullAnalysis) {
      analysis = await analyzeCareerFit({
        company: body.company,
        role: body.role,
        jobText: body.jobText,
        cvText,
      });
    }

    const application = await prisma.application.create({
      data: {
        userId: user.id,
        company: body.company,
        role: body.role,
        status: "researching",
        source: body.source,
        sourceUrl: body.sourceUrl,
        jobText: body.jobText,
        cvText,
        matchScore: analysis.matchScore,
        summary: analysis.summary,
        strengths: JSON.stringify(analysis.strengths),
        gaps: JSON.stringify(analysis.gaps),
        coverLetter: analysis.coverLetter,
        cvBullets: JSON.stringify(analysis.cvBullets),
        interviewQs: JSON.stringify(analysis.interviewQs),
        roadmap: JSON.stringify(analysis.roadmap),
      },
    });

    return res.json({ applicationId: application.id });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid job payload." });
    }
    const message = error instanceof Error ? error.message : "Could not import job.";
    return res.status(500).json({ error: message });
  }
});

api.get("/digest", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  try {
    const full = await prisma.user.findUnique({
      where: { id: user.id },
      select: { profileCv: true, name: true },
    });
    let cvText = full?.profileCv?.trim() || "";
    if (!cvText) {
      const latest = await prisma.application.findFirst({
        where: { userId: user.id },
        orderBy: { updatedAt: "desc" },
        select: { cvText: true },
      });
      cvText = latest?.cvText?.trim() || "";
    }
    if (cvText.length < 40) {
      return res.json({
        ready: false,
        message: "Add a profile CV to unlock your weekly job digest.",
        jobs: [],
      });
    }

    const tracked = await prisma.application.findMany({
      where: { userId: user.id },
      select: { company: true, role: true },
    });
    const trackedKeys = new Set(
      tracked.map((t) => `${t.company}|${t.role}`.toLowerCase())
    );
    const result = await discoverJobsForCv(cvText);
    const fresh = result.ranked
      .filter((job) => !trackedKeys.has(`${job.company}|${job.title}`.toLowerCase()))
      .slice(0, 3);

    return res.json({
      ready: true,
      weekKey: getWeekKey(new Date()),
      title: `Weekly digest · ${getWeekKey(new Date())}`,
      greeting: `Hey ${full?.name?.split(" ")[0] || "there"} — here are ${fresh.length || result.ranked.length} roles worth a look this week.`,
      scanned: result.scanned,
      sources: result.sources,
      jobs: fresh.length ? fresh : result.ranked.slice(0, 3),
      generatedAt: new Date().toISOString(),
      expiresInMs: 7 * 24 * 60 * 60 * 1000,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Digest failed.";
    return res.status(500).json({ error: message });
  }
});

api.post("/interview", async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  try {
    const body = z
      .object({
        applicationId: z.string().min(1),
        message: z.string().min(1).max(4000),
        history: z
          .array(
            z.object({
              role: z.enum(["user", "assistant"]),
              content: z.string(),
            })
          )
          .max(20)
          .default([]),
      })
      .parse(req.body);

    const application = await prisma.application.findFirst({
      where: { id: body.applicationId, userId: user.id },
    });
    if (!application) return res.status(404).json({ error: "Not found" });

    const reply = await mockInterviewReply({
      role: application.role,
      company: application.company,
      jobText: application.jobText,
      history: body.history,
      message: body.message,
    });
    return res.json({ reply });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Interview failed.";
    return res.status(500).json({ error: message });
  }
});

function getWeekKey(date: Date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}
