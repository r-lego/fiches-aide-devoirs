/**
 * Contrat §3.2 — `content/matieres.yaml`.
 * Exports : matiereSchema, Matiere, matieresSchema (tableau). Le type MatiereId vient de ./common.
 */
import { z } from 'zod';
import { matiereIdSchema } from './common';

export const matiereSchema = z.strictObject({
  id: matiereIdSchema,
  nom: z.string().min(1),
  /** Couleur principale, hexadécimale (#rrggbb). Le contraste AA est vérifié par WP3. */
  couleur: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'couleur attendue : #rrggbb'),
  /** Nom d'icône interne. */
  icone: z.string().min(1),
  ordre: z.number().int().positive(),
  /** false = affichée « bientôt ». */
  active: z.boolean(),
});
export type Matiere = z.infer<typeof matiereSchema>;

export const matieresSchema = z.array(matiereSchema);
