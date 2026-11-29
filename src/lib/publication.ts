/**
 * Règle de publication des fiches (fonction pure, testable sans Astro).
 *
 * Une fiche apparaît sur le site seulement si elle est « prête » :
 *  - statut `revu` (relue par un humain), ou
 *  - statut `genere` ET relecture indépendante faite avec le verdict `ok`.
 * Les fiches `a-revoir` ou pas encore relues restent dans le dépôt mais ne sont pas publiées.
 *
 * `toutPublier` (variable d'env. PUBLIER_TOUT=1, activée aussi avec FIXTURES=1) affiche tout,
 * pour prévisualiser le travail en cours.
 */
import type { Fiche } from '../schemas/fiche';

export function estPrete(fiche: Fiche): boolean {
  const { statut, relecture } = fiche.meta;
  if (statut === 'revu') return true;
  return statut === 'genere' && relecture?.verdict === 'ok';
}

export function fichesPubliees(fiches: readonly Fiche[], toutPublier = false): Fiche[] {
  return toutPublier ? [...fiches] : fiches.filter(estPrete);
}
