import { randomInt } from "node:crypto";

// Без неоднозначних символів (0/O, 1/I)
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

export function generateInviteCode(): string {
  let code = "";

  for (let index = 0; index < CODE_LENGTH; index += 1) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }

  return code;
}

export const normalizeInviteCode = (value: string): string =>
  value.toUpperCase().replace(/[^A-Z0-9]/g, "");

// ABCDEFGH → ABCD-EFGH
export const formatInviteCode = (code: string): string =>
  `${code.slice(0, 4)}-${code.slice(4)}`;
