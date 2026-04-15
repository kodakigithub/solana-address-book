/**
 * src/store.ts — In-Memory Contact Store
 *
 * Why in-memory?
 *   The problem requires no database. We use a plain JS array and a counter
 *   to simulate auto-incrementing primary keys. In a real app, swap this
 *   module out for a DB client (e.g. Prisma/Postgres) without touching routes.
 */

// ---------- Types ----------

export type ContactType = "wallet" | "pda";

export interface Contact {
  id: number;
  name: string;
  address: string;         // base58-encoded Solana public key
  type: ContactType;       // "wallet" = on Ed25519 curve, "pda" = off-curve
  createdAt: string;       // ISO 8601 timestamp
}

// ---------- State ----------

let contacts: Contact[] = [];
let nextId = 1; // auto-increment counter

// ---------- Helpers ----------

/** Return all contacts, optionally filtered by type, sorted by id ascending. */
export function getContacts(typeFilter?: string): Contact[] {
  let result = [...contacts];
  if (typeFilter === "wallet" || typeFilter === "pda") {
    result = result.filter((c) => c.type === typeFilter);
  }
  return result.sort((a, b) => a.id - b.id);
}

/** Find a single contact by numeric id. Returns undefined if not found. */
export function getContactById(id: number): Contact | undefined {
  return contacts.find((c) => c.id === id);
}

/** Find a contact by its Solana address (to check for duplicates). */
export function findByAddress(address: string): Contact | undefined {
  return contacts.find((c) => c.address === address);
}

/** Add a new contact and return it. */
export function addContact(
  name: string,
  address: string,
  type: ContactType
): Contact {
  const contact: Contact = {
    id: nextId++,
    name,
    address,
    type,
    createdAt: new Date().toISOString(),
  };
  contacts.push(contact);
  return contact;
}

/** Update only the name of a contact (returns updated object or undefined). */
export function updateContact(id: number, name: string): Contact | undefined {
  const contact = getContactById(id);
  if (!contact) return undefined;
  contact.name = name;
  return contact;
}

/** Delete a contact by id. Returns true if it existed, false otherwise. */
export function deleteContact(id: number): boolean {
  const index = contacts.findIndex((c) => c.id === id);
  if (index === -1) return false;
  contacts.splice(index, 1);
  return true;
}
