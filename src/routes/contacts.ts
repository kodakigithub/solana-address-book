/**
 * src/routes/contacts.ts — CRUD for Contacts
 *
 * POST   /api/contacts         — Create a contact
 * GET    /api/contacts         — List all (optional ?type=wallet|pda)
 * GET    /api/contacts/:id     — Get one by ID
 * PUT    /api/contacts/:id     — Update name
 * DELETE /api/contacts/:id     — Remove
 */

import { Router, Request, Response } from "express";
import {
  addContact,
  deleteContact,
  findByAddress,
  getContactById,
  getContacts,
  updateContact,
} from "../store";
import { isOnCurve, isValidSolanaAddress } from "../validators";

const router = Router();

// ──────────────────────────────────────────────
// POST /api/contacts  — Create a new contact
// ──────────────────────────────────────────────
router.post("/", (req: Request, res: Response) => {
  const { name, address } = req.body;

  // 1. Both fields must be present
  if (!name || !address) {
    return res.status(400).json({ error: "name and address are required" });
  }

  // 2. name must be a non-empty string
  if (typeof name !== "string" || name.trim() === "") {
    return res.status(400).json({ error: "name must be a non-empty string" });
  }

  // 3. Validate the Solana address (base58, 32 bytes)
  if (!isValidSolanaAddress(address)) {
    return res.status(400).json({ error: "Invalid Solana address" });
  }

  // 4. No duplicate addresses allowed
  if (findByAddress(address)) {
    return res.status(409).json({ error: "Address already exists" });
  }

  // 5. Auto-detect type: on-curve = wallet, off-curve = pda
  const type = isOnCurve(address) ? "wallet" : "pda";

  const contact = addContact(name.trim(), address, type);
  return res.status(201).json(contact);
});

// ──────────────────────────────────────────────
// GET /api/contacts  — List contacts
// ──────────────────────────────────────────────
router.get("/", (req: Request, res: Response) => {
  // Optional query param: ?type=wallet  or  ?type=pda
  const typeFilter = req.query.type as string | undefined;

  // If a type filter is provided but invalid, return empty (not an error)
  const results = getContacts(typeFilter);
  return res.status(200).json(results);
});

// ──────────────────────────────────────────────
// GET /api/contacts/:id  — Get a single contact
// ──────────────────────────────────────────────
router.get("/:id", (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);

  if (isNaN(id)) {
    return res.status(400).json({ error: "id must be a number" });
  }

  const contact = getContactById(id);
  if (!contact) {
    return res.status(404).json({ error: "Contact not found" });
  }

  return res.status(200).json(contact);
});

// ──────────────────────────────────────────────
// PUT /api/contacts/:id  — Update contact name
// ──────────────────────────────────────────────
router.put("/:id", (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);

  if (isNaN(id)) {
    return res.status(400).json({ error: "id must be a number" });
  }

  const { name } = req.body;

  // Name is the only field that can be updated
  if (!name || typeof name !== "string" || name.trim() === "") {
    return res.status(400).json({ error: "name is required" });
  }

  const updated = updateContact(id, name.trim());
  if (!updated) {
    return res.status(404).json({ error: "Contact not found" });
  }

  return res.status(200).json(updated);
});

// ──────────────────────────────────────────────
// DELETE /api/contacts/:id  — Remove a contact
// ──────────────────────────────────────────────
router.delete("/:id", (req: Request, res: Response) => {
  const id = parseInt(req.params.id, 10);

  if (isNaN(id)) {
    return res.status(400).json({ error: "id must be a number" });
  }

  const deleted = deleteContact(id);
  if (!deleted) {
    return res.status(404).json({ error: "Contact not found" });
  }

  return res.status(200).json({ message: "Contact deleted" });
});

export default router;
