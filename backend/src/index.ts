import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { api } from "./routes/api.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Local only — never override Render/Vercel/Neon injected env vars
if (process.env.NODE_ENV !== "production") {
  dotenv.config({ path: path.resolve(__dirname, "../.env") });
  dotenv.config({ path: path.resolve(__dirname, "../../.env.local") });
}

const app = express();
const port = Number(process.env.PORT || 4000);
const frontendOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:3000";

app.set("trust proxy", 1);
app.use(
  cors({
    origin: frontendOrigin.split(",").map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use("/api", api);

app.get("/", (_req, res) => {
  res.json({
    name: "Stride / job-finder API",
    health: "/api/health",
  });
});

app.listen(port, () => {
  console.log(`job-finder backend listening on :${port}`);
});
