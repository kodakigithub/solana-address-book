/**
 * src/index.ts — Express Application Entry Point
 *
 * This is the top-level file that:
 *  1. Creates the Express app
 *  2. Registers middleware (JSON body parser)
 *  3. Mounts all route modules at their paths
 *  4. Starts listening on port 3000
 *
 * Request flow:
 *   Client → Express → Router → Route Handler → Response
 */

import express from "express";
import contactsRouter from "./routes/contacts";
import ataRouter from "./routes/ata";
import verifyRouter from "./routes/verify";
import pdaRouter from "./routes/pda";

const app = express();
const PORT = 3000;

// ── Middleware ─────────────────────────────────────────────────────────────────
// express.json() parses incoming requests with JSON payloads.
// Without this, req.body would be undefined.
app.use(express.json());

// ── Routes ────────────────────────────────────────────────────────────────────

// CRUD contacts
// The ATA route is nested under contacts, so we mount it WITH its prefix.
// mergeParams: true in ata.ts ensures :id is accessible inside that router.
app.use("/api/contacts", contactsRouter);
app.use("/api/contacts/:id/derive-ata", ataRouter);

// Standalone endpoints
app.use("/api/verify-ownership", verifyRouter);
app.use("/api/derive-pda", pdaRouter);

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/", (_req, res) => {
  res.json({ status: "Solana Address Book API is running", port: PORT });
});

// ── Start server ──────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Server listening on http://localhost:${PORT}`);
});
