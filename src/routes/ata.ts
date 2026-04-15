/**
 * src/routes/ata.ts — Associated Token Account (ATA) Derivation
 *
 * POST /api/contacts/:id/derive-ata
 *
 * What is an ATA?
 *   Each wallet has ONE canonical token account per mint. Its address is
 *   deterministically derived from:  [owner, TOKEN_PROGRAM_ID, mint]
 *   using the ASSOCIATED_TOKEN_PROGRAM_ID as the "program" that owns the PDA.
 *
 * Why these specific seeds and programs?
 *   This is defined by the SPL Associated Token Account program spec.
 *   TOKEN_PROGRAM_ID       = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
 *   ASSOCIATED_TOKEN_PROG  = "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
 *
 * `findProgramAddressSync` bumps from 255 → 0 until the result is OFF the curve
 * (guaranteeing no private key exists for it). It returns [pubkey, bump].
 */

import { PublicKey } from "@solana/web3.js";
import { Router, Request, Response } from "express";
import { getContactById } from "../store";
import { isValidSolanaAddress } from "../validators";

const router = Router({ mergeParams: true }); // mergeParams = access :id from parent

// Constants as per the Solana SPL spec
const TOKEN_PROGRAM_ID = new PublicKey(
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
);
const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey(
  "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
);

// POST /api/contacts/:id/derive-ata
router.post("/", (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);

  if (isNaN(id)) {
    return res.status(400).json({ error: "id must be a number" });
  }

  // 1. Contact must exist
  const contact = getContactById(id);
  if (!contact) {
    return res.status(404).json({ error: "Contact not found" });
  }

  const { mintAddress } = req.body;

  // 2. mintAddress must be provided and valid
  if (!mintAddress) {
    return res.status(400).json({ error: "mintAddress is required" });
  }

  if (!isValidSolanaAddress(mintAddress)) {
    return res.status(400).json({ error: "Invalid mint address" });
  }

  const ownerPubkey = new PublicKey(contact.address);
  const mintPubkey = new PublicKey(mintAddress);

  // 3. Derive ATA using the standard seed structure:
  //    [owner_bytes, token_program_id_bytes, mint_bytes]
  //    The program that "owns" this PDA is the Associated Token Program.
  const [ata] = PublicKey.findProgramAddressSync(
    [
      ownerPubkey.toBuffer(),        // 32 bytes — who owns the token account
      TOKEN_PROGRAM_ID.toBuffer(),   // 32 bytes — which token program
      mintPubkey.toBuffer(),         // 32 bytes — which token mint
    ],
    ASSOCIATED_TOKEN_PROGRAM_ID      // the program that will own this PDA
  );

  return res.status(200).json({
    ata: ata.toBase58(),
    owner: contact.address,
    mint: mintAddress,
  });
});

export default router;
