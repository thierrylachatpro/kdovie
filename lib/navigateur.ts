// Détection du navigateur, côté client uniquement.

type NavigatorUAData = { brands?: { brand: string }[] };

// Vrai uniquement pour Google Chrome (pas Edge, Opera, Brave, Samsung
// Internet…, qui se présentent aussi comme « Chrome » dans leur user agent).
// Sert à n'afficher l'encart de l'extension Chrome qu'aux utilisateurs de
// Chrome — voir CLAUDE.md > "Extension publiée sur le Chrome Web Store".
export function estGoogleChrome(): boolean {
  if (typeof navigator === "undefined") return false;
  const uaData = (navigator as Navigator & { userAgentData?: NavigatorUAData }).userAgentData;
  if (uaData?.brands?.length) {
    return uaData.brands.some((b) => b.brand === "Google Chrome");
  }
  const ua = navigator.userAgent;
  if ("brave" in navigator) return false;
  return /Chrome\//.test(ua) && !/Edg\/|OPR\/|Opera|SamsungBrowser|YaBrowser|Vivaldi/.test(ua);
}
