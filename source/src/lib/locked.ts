/** The closed site. On GitHub Pages every file of the app is encrypted (scripts/lock_site.mjs) and the login
 *  screen (scripts/site_shell.html) puts its loader on window.__nx after a login. In the claude.ai copy and in
 *  a plain build there is no loader, and files are read from next to the page as before. */
import type { Keyring } from "./access";

export type Nx = {
  user: string;
  id: string;
  admin: boolean;
  /** Signs this person's reports to the audit trail (lib/audit.ts). Empty on a copy without that server. */
  audit: string;
  /** Address of the site, for the welcome e-mail. */
  site: string;
  ringPath: string;
  file(name: string): Promise<Uint8Array>;
  url(name: string): Promise<string>;
  text(name: string): Promise<string>;
  run(name: string): Promise<void>;
  keyring(): Promise<Keyring>;
  logout(): Promise<void>;
};

export const nx = (): Nx | null => (typeof window !== "undefined" ? ((window as unknown as { __nx?: Nx }).__nx ?? null) : null);

/** Address of a file next to the app ("audio/p-90.pt.mp3"): a decrypted copy on the closed site, the plain path elsewhere. */
export function assetUrl(path: string): Promise<string> {
  const n = nx();
  return n ? n.url(path) : Promise.resolve("./" + path);
}
