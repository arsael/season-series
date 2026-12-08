const encoder = new TextEncoder();
const hex = (bytes) =>
  Array.from(new Uint8Array(bytes), (value) =>
    value.toString(16).padStart(2, "0"),
  ).join("");
const unhex = (value) =>
  new Uint8Array(value.match(/.{2}/g).map((part) => parseInt(part, 16)));

export async function digest(value) {
  return hex(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}

export async function hashPassword(
  password,
  salt = hex(crypto.getRandomValues(new Uint8Array(16))),
) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: unhex(salt), iterations: 100000, hash: "SHA-256" },
    key,
    256,
  );
  return `pbkdf2-sha256$100000$${salt}$${hex(bits)}`;
}

export async function verifyPassword(password, encoded) {
  if (
    typeof encoded !== "string" ||
    !encoded.startsWith("pbkdf2-sha256$100000$")
  )
    return false;
  const [, , salt] = encoded.split("$");
  const computed = await hashPassword(password, salt);
  const a = encoder.encode(computed);
  const b = encoder.encode(encoded);
  let different = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++)
    different |= (a[i] || 0) ^ (b[i] || 0);
  return different === 0;
}

export function newToken() {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}

export function parseCookies(header = "") {
  return Object.fromEntries(
    header
      .split(";")
      .map((part) => part.trim().split("="))
      .filter((parts) => parts.length === 2),
  );
}

export class HttpError extends Error {
  constructor(status, message, code = "request_error") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function integer(
  value,
  { min = 0, max = 1000000, name = "Значение" } = {},
) {
  const numericInput =
    typeof value === "number" ||
    (typeof value === "string" && /^-?\d+$/.test(value));
  if (
    !numericInput ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) < min ||
    Number(value) > max
  ) {
    throw new HttpError(
      400,
      `${name}: допустимо целое число от ${min} до ${max}`,
      "invalid_number",
    );
  }
  return Number(value);
}

export function text(value, { min = 0, max = 500, name = "Текст" } = {}) {
  if (
    typeof value !== "string" ||
    value.trim().length < min ||
    value.trim().length > max
  ) {
    throw new HttpError(
      400,
      `${name}: длина от ${min} до ${max} символов`,
      "invalid_text",
    );
  }
  return value.trim();
}
