import { hostnameFromUrl } from "@/lib/url";

// Liens courts de partage Amazon (bouton « Partager » de l'app/du site :
// amzn.eu/d/…, amzn.to/…, a.co/d/…). Ils redirigent vers amazon.fr avec des
// paramètres de partage, mais sans identifiant partenaire — et comme
// getAffiliateLink ne reconnaît que le domaine amazon.fr, un cadeau
// enregistré avec un lien court ne rapportait aucune commission (ni ne
// passait par Bright Data au scraping). On résout donc le lien court côté
// serveur, une fois, à l'ajout du cadeau, et on enregistre l'adresse
// produit canonique amazon.fr. Voir CLAUDE.md > "Liens courts Amazon".

const HOTES_LIENS_COURTS = new Set(["amzn.eu", "amzn.to", "a.co"]);
const MAX_REDIRECTIONS = 5;
const TIMEOUT_MS = 5000;
const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export function isAmazonShortLink(url: string): boolean {
  const hote = hostnameFromUrl(url);
  return hote !== null && HOTES_LIENS_COURTS.has(hote);
}

// Réduit une page produit amazon.fr à https://www.amazon.fr/dp/{ASIN}, sans
// paramètres de partage/suivi. Renvoie null si ce n'est pas une page
// produit amazon.fr reconnaissable.
export function canonicalAmazonFrProductUrl(url: string): string | null {
  if (hostnameFromUrl(url) !== "amazon.fr") return null;
  let chemin: string;
  try {
    chemin = new URL(url).pathname;
  } catch {
    return null;
  }
  const asin = chemin.match(/\/(?:dp|gp\/product|gp\/aw\/d|exec\/obidos\/ASIN)\/([A-Z0-9]{10})(?:[/?]|$)/i);
  if (!asin) return null;
  return `https://www.amazon.fr/dp/${asin[1].toUpperCase()}`;
}

// Suit les redirections d'un lien court Amazon. Renvoie l'adresse finale
// (canonique si c'est une page produit amazon.fr), ou null en cas d'échec.
// Ne lève jamais d'exception.
export async function resolveAmazonShortLink(url: string): Promise<string | null> {
  let courant = url;
  for (let i = 0; i < MAX_REDIRECTIONS; i++) {
    if (!isAmazonShortLink(courant)) break;
    try {
      const reponse = await fetch(courant, {
        method: "GET",
        redirect: "manual",
        headers: { "User-Agent": USER_AGENT, "Accept-Language": "fr-FR,fr;q=0.9" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const location = reponse.headers.get("location");
      if (reponse.status < 300 || reponse.status >= 400 || !location) return null;
      courant = new URL(location, courant).toString();
    } catch (error) {
      console.log(
        "[amazon-short-link] résolution impossible —",
        error instanceof Error ? error.message : error,
      );
      return null;
    }
  }
  if (isAmazonShortLink(courant)) return null;
  return canonicalAmazonFrProductUrl(courant) ?? courant;
}

// À appeler sur toute URL produit avant de l'enregistrer : un lien court
// Amazon est remplacé par l'adresse produit résolue, toute autre URL est
// renvoyée telle quelle. En cas d'échec de résolution, l'URL d'origine est
// gardée (le lien reste fonctionnel pour l'invité, seule la commission
// manque) — jamais de blocage de l'ajout.
export async function normalizeProductUrl(url: string): Promise<string> {
  if (!isAmazonShortLink(url)) return url;
  return (await resolveAmazonShortLink(url)) ?? url;
}
