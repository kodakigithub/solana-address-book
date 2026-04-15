/**
 * src/routes/verify.ts — Ed25519 Signature Verification
 *
 * POST /api/verify-ownership
 * Body: { address: string, message: string, signature: string }
 *
 * How ed25519 verification works:
 *   1. The signer encodes their message as UTF-8 bytes.
 *   2. They sign those bytes with their 64-byte SECRET key → 64-byte signature.
 *   3. We verify using only the 32-byte PUBLIC key (address), the original
 *      message bytes, and the 64-byte signature — no secret key needed.
 *
 * Why base58 for address and signature?
 *   Base58 is Solana's standard encoding for binary data displayed to users.
 *   It's compact and avoids visually ambiguous characters (0, O, l, I).
 *
 * tweetnacl (nacl) — pure JS implementation of NaCl cryptography, audited &
 * widely used in the Solana ecosystem.
 */

import { Router, Request, Response } from "express";
import nacl from "tweetnacl";
import bs58 from "bs58";
import { isValidSolanaAddress } from "../validators";

const router = Router();

// POST /api/verify-ownership
router.post("/", (req: Request, res: Response) => {
  const { address, message, signature } = req.body;

  // 1. All three fields are required
  if (!address || !message || !signature) {
    return res.status(400).json({ error: "address, message, and signature are required" });
  }

  // 2. Validate the Solana address
  if (!isValidSolanaAddress(address)) {
    return res.status(400).json({ error: "Invalid address" });
  }

  // 3. Decode the base58 public key → 32 raw bytes
  let pubkeyBytes: Uint8Array;
  try {
    pubkeyBytes = bs58.decode(address);
    if (pubkeyBytes.length !== 32) {
      throw new Error("bad length");
    }
  } catch {
    return res.status(400).json({ error: "Invalid address encoding" });
  }

  // 4. Decode the base58 signature → 64 raw bytes
  //    Ed25519 signatures are always exactly 64 bytes.
  let sigBytes: Uint8Array;
  try {
    sigBytes = bs58.decode(signature);
    if (sigBytes.length !== 64) {
      throw new Error("bad signature length");
    }
  } catch {
    return res.status(400).json({ error: "Invalid signature: must be base58-encoded 64-byte ed25519 signature" });
  }

  // 5. Encode the message as UTF-8 bytes
  //    The signer MUST have signed the same raw UTF-8 bytes.
  const messageBytes = Buffer.from(message, "utf8");

  // 6. Verify: nacl checks that `sig` was produced by signing `msg` with
  //    the secret key corresponding to `pubkey`.
  //    Returns true/false — never throws.
  const valid = nacl.sign.detached.verify(messageBytes, sigBytes, pubkeyBytes);

  return res.status(200).json({ valid });
});

export default router;
