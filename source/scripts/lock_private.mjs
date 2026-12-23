#!/usr/bin/env node
/* Locks a private data file (sales targets and the like) so it can live in this public repository.
 *
 *   node scripts/lock_private.mjs <file.json> --ring <gh-pages checkout>/access/keyring.json
 *
 * Writes private/<file.json>.<site key id>.bin, encrypted with the site's public key: only someone signed in
 * can open it, in the app, with nx().text("private/<file.json>"). lock_site.mjs copies it into the site.
 * Never commit the open file. The app shows nothing where the data cannot be opened. */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sealFile } from "./lock_site.mjs";

const [src, flag, ring] = process.argv.slice(2);
if (!src || flag !== "--ring" || !ring) { console.error("usage: lock_private.mjs <file.json> --ring <keyring.json>"); process.exit(2); }
const text = readFileSync(src, "utf8"), { pub } = JSON.parse(readFileSync(ring, "utf8"));
const min = JSON.stringify(JSON.parse(text)), name = basename(src);
const dir = join(dirname(fileURLToPath(import.meta.url)), "../private");
mkdirSync(dir, { recursive: true });
for (const f of readdirSync(dir)) if (f.startsWith(name + ".") && f.endsWith(".bin")) rmSync(join(dir, f));
const out = `${name}.${createHash("sha256").update(pub).digest("hex").slice(0, 12)}.bin`;
writeFileSync(join(dir, out), await sealFile(pub, Buffer.from(min), true));
console.log("locked private/" + out);
