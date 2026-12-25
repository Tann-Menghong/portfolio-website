const ALPHABET = "0123456789abcdefghijkmnpqrstuvwxyz";

/** Short, URL-safe, collision-resistant enough for one person's website. */
export function newId(length = 10): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  let id = "";
  for (const byte of bytes) id += ALPHABET[byte % ALPHABET.length];
  return id;
}
