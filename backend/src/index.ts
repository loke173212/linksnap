import "dotenv/config";
import express, { Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import urlRouter from "./routes/urls";
import prisma from "./lib/prisma";

const app = express();
const PORT: number = 3000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

app.use(helmet({ contentSecurityPolicy: false }));

app.use(cors({
    origin: ["http://localhost", "http://localhost:5173", "http://localhost:80"],
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const redirectLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    message: { error: "Too many redirect requests. Please slow down." },
    standardHeaders: true,
    legacyHeaders: false,
});

app.get("/", (req: Request, res: Response) => {
    res.json({ message: "LinkSnap API is running!" });
});

app.use("/urls", urlRouter);

// POST /unlock/:shortCode — validate password and redirect
app.post("/unlock/:shortCode", redirectLimiter, async (req: Request, res: Response) => {
    const shortCode = req.params["shortCode"] as string;
    const { password } = req.body;

    const url = await prisma.url.findUnique({ where: { shortCode } });

    if (!url) {
        res.status(404).send(renderPasswordPage(shortCode, "Link not found."));
        return;
    }

    const match = await bcrypt.compare(password || "", url.password || "");
    if (!match) {
        res.status(401).send(renderPasswordPage(shortCode, "Incorrect password. Try again."));
        return;
    }

    await prisma.url.update({ where: { id: url.id }, data: { clicks: url.clicks + 1 } });
    res.redirect(url.originalUrl);
});

// GET /:shortCode — redirect short link to original URL
app.get("/:shortCode", redirectLimiter, async (req: Request, res: Response) => {
    const shortCode = req.params["shortCode"] as string;

    const url = await prisma.url.findUnique({ where: { shortCode } });

    if (!url) {
        res.status(404).json({ error: "Short URL not found" });
        return;
    }

    if (url.expiresAt && new Date() > url.expiresAt) {
        res.status(410).json({ error: "This link has expired." });
        return;
    }

    if (url.maxClicks !== null && url.clicks >= url.maxClicks) {
        res.status(410).json({ error: "This link has reached its maximum number of uses." });
        return;
    }

    if (url.password) {
        res.send(renderPasswordPage(shortCode));
        return;
    }

    await prisma.url.update({ where: { id: url.id }, data: { clicks: url.clicks + 1 } });
    res.redirect(url.originalUrl);
});

function renderPasswordPage(shortCode: string, error?: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>LinkSnap — Protected Link</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #0a0a0a; color: #f0ede8;
      font-family: 'DM Mono', 'Courier New', monospace;
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
    }
    .card {
      background: #111; border: 1px solid #222; border-radius: 16px;
      padding: 2rem; width: 100%; max-width: 400px;
    }
    .logo { font-size: 1.25rem; font-weight: 700; margin-bottom: 0.5rem; }
    .subtitle { font-size: 0.75rem; color: #666; margin-bottom: 1.5rem; letter-spacing: 1px; text-transform: uppercase; }
    label { font-size: 0.75rem; color: #666; letter-spacing: 1px; text-transform: uppercase; display: block; margin-bottom: 0.5rem; }
    input[type="password"] {
      width: 100%; background: #0a0a0a; border: 1px solid #2a2a2a;
      border-radius: 10px; padding: 0.875rem 1rem; color: #f0ede8;
      font-family: inherit; font-size: 0.875rem; outline: none; margin-bottom: 1rem;
    }
    input[type="password"]:focus { border-color: #555; }
    button {
      width: 100%; background: #f0ede8; color: #0a0a0a; border: none;
      border-radius: 10px; padding: 0.875rem; font-family: inherit;
      font-weight: 600; font-size: 0.875rem; cursor: pointer;
    }
    button:hover { opacity: 0.9; }
    .error { color: #e05555; font-size: 0.8rem; margin-bottom: 1rem; }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">⚡ LinkSnap</div>
    <p class="subtitle">This link is password protected</p>
    ${error ? `<p class="error">${error}</p>` : ""}
    <form method="POST" action="/unlock/${shortCode}">
      <label for="password">Enter password</label>
      <input type="password" id="password" name="password" autofocus placeholder="••••••••" required />
      <button type="submit">Unlock →</button>
    </form>
  </div>
</body>
</html>`;
}

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
