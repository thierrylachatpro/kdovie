// Prénom de l'organisateur tel qu'affiché publiquement (« Organisée par
// Dorine ») : espaces retirés, première lettre en majuscule (certains
// organisateurs saisissent leur prénom en minuscules). null si vide.
export function prenomAffiche(brut: unknown): string | null {
  if (typeof brut !== "string") return null;
  const prenom = brut.trim();
  if (!prenom) return null;
  return prenom.charAt(0).toLocaleUpperCase("fr-FR") + prenom.slice(1);
}
