/**
 * src/routes/pda.ts — Program Derived Address (PDA) Derivation
 *
 * POST /api/derive-pda
 * Body: { programId: string, seeds: string[] }
 *
 * What is a PDA?
 *   A PDA is a Solana address that NO ONE holds a private key for.
 *   Programs use them as "owned" accounts — like a smart-contract-controlled
 *   storage slot. They are deterministically derived from seeds + programId.
 *
 * How findProgramAddressSync works:
 *   1. Take your seeds and append a single "bump" byte (starting at 255).
 *   2. Hash everything with SHA-256.
 *   3. If the resulting point is OFF the Ed25519 curve → that's your PDA!
 *   4. If it's on-curve → decrement bump and try again.
 *   5. The final bump is returned so callers can reproduce the same nonce.
 *
 * Seed constraints (from the Solana runtime):
 *   - Each seed must be ≤ 32 bytes when encoded as UTF-8.
 *   - Max 16 seeds total, max combined length 128 bytes (enforced by runtime,
 *     but we only need to check the 32-byte per-seed limit here).
 */

import { PublicKey } from "@solana/web3.js";
import { Router, Request, Response } from "express";
import { isValidSolanaAddress } from "../validators";

const router = Router();

const MAX_SEED_BYTE_LENGTH = 32; // Solana runtime enforces this

// POST /api/derive-pda
router.post("/", (req: Request, res: Response) => {
  const { programId, seeds } = req.body;

  // 1. programId must be present and a valid Solana address
  if (!programId) {
    return res.status(400).json({ error: "programId is required" });
  }

  if (!isValidSolanaAddress(programId)) {
    return res.status(400).json({ error: "Invalid programId" });
  }

  // 2. seeds must be an array (can be empty per spec, but at least present)
  if (!seeds || !Array.isArray(seeds)) {
    return res.status(400).json({ error: "seeds must be an array of strings" });
  }

  // 3. Convert each string seed to a UTF-8 Buffer and validate length
  const seedBuffers: Buffer[] = [];
  for (const seed of seeds) {
    if (typeof seed !== "string") {
      return res.status(400).json({ error: "Each seed must be a string" });
    }

    const buf = Buffer.from(seed, "utf8");

    // Solana runtime hard limit: each seed ≤ 32 bytes
    if (buf.length > MAX_SEED_BYTE_LENGTH) {
      return res.status(400).json({
        error: `Seed "${seed}" exceeds 32 bytes (got ${buf.length} bytes)`,
      });
    }

    seedBuffers.push(buf);
  }

  // 4. Derive the PDA
  //    findProgramAddressSync is synchronous and deterministic — same seeds +
  //    programId will ALWAYS produce the same PDA and bump.
  try {
    const [pda, bump] = PublicKey.findProgramAddressSync(
      seedBuffers,
      new PublicKey(programId)
    );

    return res.status(200).json({
      pda: pda.toBase58(),
      bump,                 // 0–255, needed to recreate the PDA later
    });
  } catch (err) {
    // This can happen for malformed inputs that slip past our checks
    return res.status(400).json({ error: "Failed to derive PDA" });
  }
});

export default router;
