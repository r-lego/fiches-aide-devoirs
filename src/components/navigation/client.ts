/**
 * Script client unique (vanilla, aucune donnée envoyée) : préférences d'affichage, favoris et
 * « récemment consultées », tous persistés dans localStorage.
 *
 * Contrat DOM :
 *  - [data-pref-toggle="theme"|"text"]   boutons de l'en-tête (aria-pressed)
 *  - [data-fiche-meta]                   (page fiche) data-id, data-titre, data-href, data-matiere, data-niveaux
 *  - [data-fav-toggle]                   bouton favori de la fiche
 *  - [data-list="recents"|"favoris"]     <ul> remplis ici ; [data-section="recents"] masqué si vide ;
 *                                        [data-empty="favoris"] affiché si vide
 * Attributs sur <html> (partagés avec le design system) : data-theme="light|dark", data-texte="grand".
 * Le « sans flash » du thème est géré par un petit script inline dans le <head> (Base.astro).
 */

interface Entry {
  id: string;
  titre: string;
  href: string;
  matiere: string;
  niveaux: string;
}

const KEYS = { theme: 'fr:theme', text: 'fr:texte', favoris: 'fr:favoris', recents: 'fr:recents' } as const;
const MAX_RECENTS = 6;

function lire(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function ecrire(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* stockage indisponible (navigation privée…) : on ignore */
  }
}
function lireListe(key: string): Entry[] {
  try {
    const data = JSON.parse(lire(key) ?? '[]');
    return Array.isArray(data)
      ? data.filter((e) => e && typeof e.id === 'string' && typeof e.titre === 'string' && typeof e.href === 'string')
      : [];
  } catch {
    return [];
  }
}
const ecrireListe = (key: string, list: Entry[]) => ecrire(key, JSON.stringify(list));

/* ---------------------------------------------------------------- préférences */

const root = document.documentElement;

function themeEffectif(): 'dark' | 'light' {
  const t = root.getAttribute('data-theme');
  if (t === 'dark' || t === 'light') return t;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function majPrefs() {
  document.querySelectorAll<HTMLButtonElement>('[data-pref-toggle="theme"]').forEach((b) => {
    b.setAttribute('aria-pressed', String(themeEffectif() === 'dark'));
  });
  document.querySelectorAll<HTMLButtonElement>('[data-pref-toggle="text"]').forEach((b) => {
    b.setAttribute('aria-pressed', String(root.getAttribute('data-texte') === 'grand'));
  });
}

document.addEventListener('click', (ev) => {
  const target = (ev.target as Element | null)?.closest<HTMLElement>('[data-pref-toggle]');
  if (!target) return;
  if (target.dataset.prefToggle === 'theme') {
    const next = themeEffectif() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    ecrire(KEYS.theme, next);
  } else {
    const grand = root.getAttribute('data-texte') === 'grand';
    if (grand) root.removeAttribute('data-texte');
    else root.setAttribute('data-texte', 'grand');
    ecrire(KEYS.text, grand ? null : 'grand');
  }
  majPrefs();
});

/* -------------------------------------------------------------------- favoris */

function metaFiche(): Entry | null {
  const el = document.querySelector<HTMLElement>('[data-fiche-meta]');
  if (!el) return null;
  const d = el.dataset;
  if (!d.id || !d.titre || !d.href) return null;
  return { id: d.id, titre: d.titre, href: d.href, matiere: d.matiere ?? '', niveaux: d.niveaux ?? '' };
}

function majBoutonsFavori() {
  const meta = metaFiche();
  if (!meta) return;
  const estFavori = lireListe(KEYS.favoris).some((e) => e.id === meta.id);
  document.querySelectorAll<HTMLButtonElement>('[data-fav-toggle]').forEach((b) => {
    b.setAttribute('aria-pressed', String(estFavori));
    const star = b.querySelector('[data-fav-star]');
    const label = b.querySelector('[data-fav-label]');
    if (star) star.textContent = estFavori ? '★' : '☆';
    if (label) label.textContent = estFavori ? 'Retirer des favoris' : 'Ajouter aux favoris';
  });
}

document.addEventListener('click', (ev) => {
  if (!(ev.target as Element | null)?.closest('[data-fav-toggle]')) return;
  const meta = metaFiche();
  if (!meta) return;
  const liste = lireListe(KEYS.favoris);
  const reste = liste.filter((e) => e.id !== meta.id);
  ecrireListe(KEYS.favoris, reste.length === liste.length ? [...liste, meta] : reste);
  majBoutonsFavori();
});

function lienFiche(e: Entry, retirable: boolean): HTMLLIElement {
  const li = document.createElement('li');
  const bloc = document.createElement('span');
  const a = document.createElement('a');
  a.href = e.href;
  a.textContent = e.titre;
  bloc.append(a);
  if (e.niveaux) {
    const small = document.createElement('small');
    small.textContent = ` · ${e.niveaux}`;
    bloc.append(small);
  }
  li.append(bloc);
  if (retirable) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn-mini';
    b.textContent = 'Retirer';
    b.setAttribute('aria-label', `Retirer « ${e.titre} » des favoris`);
    b.addEventListener('click', () => {
      ecrireListe(KEYS.favoris, lireListe(KEYS.favoris).filter((x) => x.id !== e.id));
      rendreListes();
    });
    li.append(b);
  }
  return li;
}

function rendreListes() {
  const recents = lireListe(KEYS.recents);
  const favoris = lireListe(KEYS.favoris);
  const ulRecents = document.querySelector<HTMLUListElement>('[data-list="recents"]');
  if (ulRecents) {
    ulRecents.replaceChildren(...recents.map((e) => lienFiche(e, false)));
    const section = document.querySelector<HTMLElement>('[data-section="recents"]');
    if (section) section.hidden = recents.length === 0;
  }
  const ulFavoris = document.querySelector<HTMLUListElement>('[data-list="favoris"]');
  if (ulFavoris) {
    ulFavoris.replaceChildren(...favoris.map((e) => lienFiche(e, true)));
    const vide = document.querySelector<HTMLElement>('[data-empty="favoris"]');
    if (vide) vide.hidden = favoris.length > 0;
  }
}

function enregistrerConsultation() {
  const meta = metaFiche();
  if (!meta) return;
  const liste = [meta, ...lireListe(KEYS.recents).filter((e) => e.id !== meta.id)].slice(0, MAX_RECENTS);
  ecrireListe(KEYS.recents, liste);
}

majPrefs();
enregistrerConsultation();
majBoutonsFavori();
rendreListes();
