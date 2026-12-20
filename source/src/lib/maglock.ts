/** NexMagazine login: opens the magazine that scripts/lock_magazine.mjs encrypted.
 *  A login's password makes a key (PBKDF2-SHA256) that unlocks the magazine's own key, which
 *  decrypts the magazine (AES-256-GCM, gzipped). A wrong name or password unlocks nothing. */

export type Locked = {
  v: number;
  kdf: { name: string; hash: string; iter: number };
  z?: string;
  keys: Record<string, { s: string; iv: string; k: string }>;
  iv: string;
  data: string;
};

const enc = new TextEncoder();
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const toB64 = (u8: Uint8Array) => btoa(Array.from(u8, (c) => String.fromCharCode(c)).join(""));

/** Accents, case and outer spaces don't matter in names; spaces and dashes don't in passwords. Same as the script. */
export const normUser = (u: string) => u.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
export const normPass = (p: string) => p.replace(/[\s-]/g, "");

export async function userId(u: string): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode("nexmag|" + normUser(u))));
  return Array.from(h, (x) => x.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

/** True when this browser can open the magazine (Web Crypto and gzip streams). */
export const canUnlock = () =>
  typeof crypto !== "undefined" && !!crypto.subtle && typeof DecompressionStream !== "undefined";

/** The magazine's key for this login, or null. An unknown name costs the same time as a wrong password. */
export async function unlockKey(L: Locked, user: string, pass: string): Promise<Uint8Array | null> {
  const e = L.keys[await userId(user)];
  const base = await crypto.subtle.importKey("raw", enc.encode(normPass(pass)), "PBKDF2", false, ["deriveKey"]);
  const kek = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: e ? b64(e.s) : new Uint8Array(16), iterations: L.kdf.iter },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  if (!e) return null;
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(e.iv) }, kek, b64(e.k)));
  } catch {
    return null;
  }
}

/** The magazine's HTML, decrypted with its key. Throws if the key doesn't fit. */
export async function openMagazine(L: Locked, raw: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new Uint8Array(raw), "AES-GCM", false, ["decrypt"]);
  const buf = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(L.iv) }, key, b64(L.data));
  if (L.z !== "gzip") return new TextDecoder().decode(buf);
  const out = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(out).text();
}

/* The unlocked key is kept for this browser tab only, so a reload doesn't ask again; Sign out forgets it. */
const SK = "nexmag:k";
export function rememberKey(raw: Uint8Array) { try { sessionStorage.setItem(SK, toB64(raw)); } catch { /* storage off */ } }
export function recallKey(): Uint8Array | null { try { const v = sessionStorage.getItem(SK); return v ? b64(v) : null; } catch { return null; } }
export function forgetKey() { try { sessionStorage.removeItem(SK); } catch { /* storage off */ } }

type Snap = { exists: boolean; data(): Record<string, unknown> | undefined };
type Db = { doc(path: string): { get(): Promise<Snap> } };

const within = <X,>(p: Promise<X>, ms: number) =>
  Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);

/** Loads the locked magazine: from claude.ai's database inside claude.ai, else from nexmagazine/locked.json next to the app.
 *  Errors: "signin" (claude.ai, signed out), "missing", "timeout". */
export async function loadLocked(): Promise<Locked> {
  const w = window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } };
  if (typeof w.claude?.use === "function") {
    const db = (await within(w.claude.use("db"), 25000)) as Db | null;
    if (!db) throw new Error("signin");
    const meta = await within(db.doc("nexmag/meta").get(), 20000);
    if (!meta.exists) throw new Error("missing");
    const m = meta.data() as unknown as Omit<Locked, "data"> & { n: number };
    const parts = await within(Promise.all(Array.from({ length: m.n }, (_, i) => db.doc("nexmag/c" + i).get())), 30000);
    if (parts.some((p) => !p.exists)) throw new Error("missing");
    const { n: _n, ...rest } = m as typeof m & { len?: number };
    return { ...rest, data: parts.map((p) => String((p.data() as { d?: string }).d || "")).join("") } as Locked;
  }
  const r = await fetch("./nexmagazine/locked.json", { cache: "no-cache" });
  if (!r.ok) throw new Error("missing");
  return (await r.json()) as Locked;
}
