/**
 * Contrat §3.5 — `content/fiches/{matiere}/{slug}.yaml`.
 *
 * Exports :
 *  - ficheSchema, Fiche                 : la fiche complète
 *  - ficheMetaSchema, FicheMeta, FICHE_STATUTS, FicheStatut
 *  - Exemple, ContreExemple, ErreurFrequente, Question, Vocabulaire, Methode, ProgrammeFiche (types des blocs)
 *  - FicheResume, ficheResume(fiche)    : { id, titre, matiere, dureeLecture } pour AvantApres / listes
 *
 * Figures (facultatives, voir figure.ts) : `figures` (max 2, sous « Comprendre ») et `figure` sur exemple,
 * contreExemple, question et methode. Les types `FigureSpec`… sont exportés par `./figure`.
 * Tous les champs texte acceptent du Markdown simple + LaTeX (`$…$`, `$$…$$`).
 * Le schéma porte les cardinalités ; les règles inter-fichiers sont vérifiées par `content:check` (WP7).
 * Les longueurs en mots (comprendre : 80-250) ne sont PAS vérifiées ici (contrôle éditorial, WP7).
 * Règle (hors schéma) : `meta.statut: revu` => fichier intouchable par un agent (voir AGENTS.md).
 */
import { z } from 'zod';
import { figureSchema } from './figure';
import { ficheIdSchema, isoDateSchema, itemIdSchema, matiereIdSchema, type FicheId, type MatiereId } from './common';

const txt = z.string().min(1);

export const exempleSchema = z.strictObject({
  enonce: txt,
  /** Figure facultative, affichée entre l'énoncé et la réponse. */
  figure: figureSchema.optional(),
  solution: txt,
  commentaire: txt.nullish(),
});
export const contreExempleSchema = z.strictObject({ enonce: txt, figure: figureSchema.optional(), pourquoiFaux: txt });
export const erreurFrequenteSchema = z.strictObject({ erreur: txt, cause: txt, commentAider: txt });
export const questionSchema = z.strictObject({ question: txt, figure: figureSchema.optional(), reponseAttendue: txt });
export const vocabulaireSchema = z.strictObject({ terme: txt, definition: txt });
export const methodeSchema = z.strictObject({
  etapes: z.array(txt).min(1),
  /** Figure facultative, affichée après les étapes. */
  figure: figureSchema.optional(),
  redaction: txt.nullish(),
});
export const programmeFicheSchema = z.strictObject({
  attendus: z.array(txt).min(1),
  horsProgramme: z.array(txt).default([]),
});

export const FICHE_STATUTS = ['genere', 'a-revoir', 'revu'] as const;
export type FicheStatut = (typeof FICHE_STATUTS)[number];

export const ficheMetaSchema = z.strictObject({
  statut: z.enum(FICHE_STATUTS),
  generePar: txt,
  relecture: z
    .strictObject({
      verdict: z.enum(['ok', 'a-revoir']),
      remarques: z.array(z.string()).default([]),
    })
    .nullish(),
  majLe: isoDateSchema,
});

export const ficheSchema = z
  .strictObject({
    id: ficheIdSchema,
    titre: txt,
    matiere: matiereIdSchema,
    /** ≥ 1 item de référentiel (ids complets). */
    rattachements: z.array(itemIdSchema).min(1),
    /** Ids de fiches ; peuvent ne pas exister encore (avertissement par content:check, pas erreur). */
    prerequis: z.array(ficheIdSchema).default([]),
    voirAussi: z.array(ficheIdSchema).default([]),
    /** Minutes. */
    dureeLecture: z.number().int().min(1).max(30),
    /** 2-3 phrases, ≤ 400 caractères. */
    enBref: txt.max(400),
    programme: programmeFicheSchema,
    comprendre: txt,
    /** 0 à 2 figures, affichées sous « Comprendre » (docs/guide-figures.md). */
    figures: z.array(figureSchema).max(2).optional(),
    methode: methodeSchema.nullish(),
    exemples: z.array(exempleSchema).min(2).max(4),
    contreExemples: z.array(contreExempleSchema).min(1),
    erreursFrequentes: z.array(erreurFrequenteSchema).min(1),
    expliquer: z.array(txt).min(1),
    questions: z.array(questionSchema).min(3).max(5),
    vocabulaire: z.array(vocabulaireSchema).nullish(),
    pourAllerPlusLoin: txt.nullish(),
    meta: ficheMetaSchema,
  })
  .refine((f) => f.id.startsWith(`${f.matiere}/`), { error: 'le préfixe de `id` doit être égal à `matiere`', path: ['id'] });

export type Fiche = z.infer<typeof ficheSchema>;
export type FicheMeta = z.infer<typeof ficheMetaSchema>;
export type Exemple = z.infer<typeof exempleSchema>;
export type ContreExemple = z.infer<typeof contreExempleSchema>;
export type ErreurFrequente = z.infer<typeof erreurFrequenteSchema>;
export type Question = z.infer<typeof questionSchema>;
export type Vocabulaire = z.infer<typeof vocabulaireSchema>;
export type Methode = z.infer<typeof methodeSchema>;
export type ProgrammeFiche = z.infer<typeof programmeFicheSchema>;

/** Résumé d'une fiche (liens prérequis / suites, listes). */
export interface FicheResume {
  id: FicheId;
  titre: string;
  matiere: MatiereId;
  dureeLecture: number;
}
export const ficheResume = (f: Pick<Fiche, 'id' | 'titre' | 'matiere' | 'dureeLecture'>): FicheResume => ({
  id: f.id,
  titre: f.titre,
  matiere: f.matiere,
  dureeLecture: f.dureeLecture,
});
