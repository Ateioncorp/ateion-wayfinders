import { hash, verify } from "@node-rs/argon2";

/** argon2id with the library's defaults (OWASP minimum: 19 MiB, 2 passes). */
export const hashPassword = (password: string) => hash(password);

let dummyHash: Promise<string> | undefined;

/**
 * Pass null when the account does not exist or has no password: a dummy hash is still checked,
 * so the reply takes as long and does not reveal which emails are registered.
 */
export const verifyPassword = async (storedHash: string | null, password: string) => {
  dummyHash ??= hash("dummy-password-for-timing");
  const ok = await verify(storedHash ?? (await dummyHash), password).catch(() => false);
  return storedHash !== null && ok;
};
