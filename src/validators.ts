/**
 * src/validators.ts — Solana Address Validation
 *
 * Solana public keys are 32-byte values encoded in base58.
 * @solana/web3.js's `PublicKey` constructor already validates this:
 *   - it rejects strings that decode to ≠ 32 bytes
 *   - it rejects non-base58 characters
 * We just wrap it in a try/catch.
 *
 * On-curve vs Off-curve (wallet vs PDA):
 *   Ed25519 is the signature scheme Solana wallets use.
 *   A "wallet" address sits ON the Ed25519 curve, meaning there exists
 *   a private key that corresponds to it.
 *   A PDA (Program Derived Address) is deliberately PUSHED OFF the curve
 *   using `findProgramAddressSync`, so no private key can ever sign for it.
 *   `PublicKey.isOnCurve()` uses the underlying libsodium check to detect this.
 */

import { PublicKey } from "@solana/web3.js";

/**
 * Returns true if `address` is a valid base58-encoded 32-byte Solana public key.
 */
export function isValidSolanaAddress(address: string): boolean {
  try {
    new PublicKey(address); // throws if invalid
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns true if the address lies ON the Ed25519 curve (i.e. it's a wallet).
 * Returns false if it's off-curve (i.e. it's a PDA or otherwise off-curve key).
 *
 * Assumes `address` has already been validated with `isValidSolanaAddress`.
 */
export function isOnCurve(address: string): boolean {
  const pubkeyBytes = new PublicKey(address).toBytes();
  return PublicKey.isOnCurve(pubkeyBytes);
}
