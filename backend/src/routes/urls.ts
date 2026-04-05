import { Router, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import prisma from "../lib/prisma";
import { validateUrl } from "../utils/urlValidation";
import { checkSafeBrowsing } from "../utils/safeBrowsing";

const router = Router();

const createLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { error: "Too many links created from this IP. Please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
});

// GET /urls — return all non-private urls
router.get("/", async (req: Request, res: Response) => {
    const urls = await prisma.url.findMany({
        where: { isPrivate: false },
        orderBy: { createdAt: "desc" },
    });
    res.json(urls);
});

// POST /urls — create a new short url
router.post("/", createLimiter, async (req: Request, res: Response) => {
    const { originalUrl, customCode, expiresAt, password, isPrivate, maxClicks, tags } = req.body;

    if (!originalUrl) {
        res.status(400).json({ error: "originalUrl is required" });
        return;
    }

    const validation = validateUrl(originalUrl);
    if (!validation.valid) {
        res.status(400).json({ error: validation.error });
        return;
    }

    const safetyCheck = await checkSafeBrowsing(originalUrl);
    if (!safetyCheck.safe) {
        res.status(400).json({ error: safetyCheck.error });
        return;
    }

    // Validate custom code if provided
    if (customCode !== undefined && customCode !== "") {
        if (!/^[a-zA-Z0-9_-]{3,30}$/.test(customCode)) {
            res.status(400).json({ error: "Custom code must be 3–30 characters and contain only letters, numbers, hyphens, or underscores." });
            return;
        }
        const existing = await prisma.url.findUnique({ where: { shortCode: customCode } });
        if (existing) {
            res.status(409).json({ error: "That custom code is already taken." });
            return;
        }
    }

    const shortCode = (customCode && customCode !== "") ? customCode : Math.random().toString(36).substring(2, 8);
    const hashedPassword = password ? await bcrypt.hash(password, 10) : null;

    const newUrl = await prisma.url.create({
        data: {
            originalUrl,
            shortCode,
            expiresAt: expiresAt ? new Date(expiresAt) : null,
            password: hashedPassword,
            isPrivate: isPrivate === true,
            maxClicks: maxClicks ? parseInt(maxClicks) : null,
            tags: Array.isArray(tags) ? tags : [],
        },
    });

    // Don't return the hashed password to the client
    const { password: _, ...safeUrl } = newUrl;
    res.status(201).json({ ...safeUrl, hasPassword: !!hashedPassword });
});

// PATCH /urls/:id — edit original URL or tags
router.patch("/:id", async (req: Request, res: Response) => {
    const id = parseInt(req.params["id"] as string);
    const { originalUrl, tags } = req.body;

    const url = await prisma.url.findUnique({ where: { id } });
    if (!url) {
        res.status(404).json({ error: "URL not found" });
        return;
    }

    if (originalUrl) {
        const validation = validateUrl(originalUrl);
        if (!validation.valid) {
            res.status(400).json({ error: validation.error });
            return;
        }
        const safetyCheck = await checkSafeBrowsing(originalUrl);
        if (!safetyCheck.safe) {
            res.status(400).json({ error: safetyCheck.error });
            return;
        }
    }

    const updated = await prisma.url.update({
        where: { id },
        data: {
            ...(originalUrl && { originalUrl }),
            ...(Array.isArray(tags) && { tags }),
        },
    });

    const { password: _, ...safeUrl } = updated;
    res.json({ ...safeUrl, hasPassword: !!updated.password });
});

// DELETE /urls/:id
router.delete("/:id", async (req: Request, res: Response) => {
    const id = parseInt(req.params["id"] as string);

    const url = await prisma.url.findUnique({ where: { id } });
    if (!url) {
        res.status(404).json({ error: "URL not found" });
        return;
    }

    await prisma.url.delete({ where: { id } });
    res.status(200).json({ message: "URL deleted successfully" });
});

export default router;
