
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

// Convert a plain password into a secure hash.
export async function hashPassword(
  password: string
): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

// Compare the entered password with the stored hash.
export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}
