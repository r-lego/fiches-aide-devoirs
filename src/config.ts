/**
 * Configuration du site (WP4). Valeurs PROVISOIRES : à remplacer par le lot « mise en ligne ».
 */

/** URL publique du site (sitemap, Open Graph). */
export const SITE_URL = 'https://fiches-reperes.example.org';

export const SITE_NAME = 'Fiches Repères';

/** Dépôt GitHub qui reçoit les signalements d'erreur (issues). Valeur provisoire. */
export const GITHUB_REPO = 'OWNER/REPO';

/** Lien « Signaler une erreur » : seul l'id de la fiche est transmis, aucune donnée personnelle. */
export function signalerErreurUrl(ficheId: string, titre: string): string {
  const params = new URLSearchParams({
    title: `Erreur dans la fiche ${ficheId}`,
    body: `Fiche : ${titre} (${ficheId})\n\nDécrivez l'erreur constatée :\n`,
  });
  return `https://github.com/${GITHUB_REPO}/issues/new?${params.toString()}`;
}
