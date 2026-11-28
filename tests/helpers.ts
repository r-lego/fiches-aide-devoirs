import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./fixtures/', import.meta.url));

/** Lit un YAML de tests/fixtures/ (chemin relatif à ce dossier), comme le ferait le loader Astro. */
export function readFixture(rel: string): unknown {
  return parse(readFileSync(root + rel, 'utf8'));
}
