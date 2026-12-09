# Kdovie — contexte projet pour Claude Code

Ce fichier est le pont entre le cadrage fait en amont (dans une conversation Cowork avec Claude, qui joue le rôle de chef de projet) et le développement effectif, fait ici avec Claude Code. Lis-le en entier avant de commencer à coder. Ne redécide pas ce qui est déjà tranché ci-dessous sans en discuter avec l'utilisateur — ces choix viennent d'un travail de cadrage déjà validé.

## Vision produit

Plateforme web de listes de cadeaux généraliste et multi-événements : un compte permanent par utilisateur, auquel se rattachent toutes ses listes dans le temps (naissance, anniversaire récurrent, mariage, Noël, pot de départ, crémaillère...), avec ajout d'articles depuis n'importe quelle boutique en ligne et cotisation fractionnée possible sur n'importe quel cadeau.

Différenciation vs le marché français existant (Mes Envies, Milirose, iKadoo, Kadolog, Tilune, Zankyou) : personne ne combine aujourd'hui compte persistant multi-événements + cagnotte fractionnée fiable sur un article externe.

## Stack technique (déjà tranchée, ne pas remettre en question)

- Next.js (App Router) + TypeScript + Tailwind v4
- Supabase : Postgres + Auth + Realtime (le realtime sert à la synchronisation anti-doublon des réservations)
- Stripe Connect (comptes Express) pour la cagnotte fractionnée — le flux d'argent doit toujours transiter directement via Stripe vers l'organisateur, jamais collecté d'abord sur un compte intermédiaire (pour rester hors du champ de l'agrément ACPR)
- Resend pour les emails transactionnels
- Hébergement Vercel
- Domaine : kdovie.com (acheté), kdovie.fr et kdovie.app à réserver

## Périmètre fonctionnel du MVP

**Dans le périmètre :**
- Compte utilisateur permanent, plusieurs événements dans le temps rattachés au même compte
- Gabarits de liste par type d'événement (naissance, anniversaire, mariage, Noël, pot de départ, crémaillère, baptême)
- Ajout d'article par collage d'URL avec scraping des métadonnées (titre, prix, image) — pas d'extension navigateur en v1
- Réservation d'un article par un invité sans compte obligatoire, synchronisation temps réel anti-doublon
- Cagnotte et contribution fractionnée sur un article externe (pas seulement un fonds cash générique)
- Liens d'affiliation générés automatiquement quand un programme existe (Amazon Associates, Awin/Fnac...), sinon lien direct — respecter les règles de chaque programme (pas de redirection automatique, pas d'iframe, attribut nofollow)
- Confidentialité : l'adresse du bénéficiaire n'est jamais transmise à un vendeur tiers

**Hors périmètre v1 (backlog v2, ne pas développer maintenant) :**
IA/suggestions, marketplace artisanale, app mobile native, offre B2B/comités d'entreprise, cercle social persistant entre événements, suivi de remerciements automatisé, seconde main, alertes de prix.

~~Extension navigateur dédiée~~ **greenlightée le 5 septembre 2026** — voir "Extension navigateur Chrome — ajouter un cadeau depuis n'importe quel site" plus bas, ce n'est plus du backlog v2.

## Règle de gestion : réservation vs cotisation par article

Chaque article a un mode : `automatique` (défaut), `cotisation_obligatoire`, ou `cotisation_impossible`.

- `automatique` : le premier invité qui agit détermine le mode pour tous les suivants. S'il réserve, l'article se verrouille en réservation directe (option cotiser masquée pour les autres). S'il cotise, même partiellement, l'article bascule en mode cagnotte (option réserver masquée pour les autres).
- `cotisation_obligatoire` : réglable par l'organisateur à la création de l'article. Aucune réservation directe n'est jamais proposée.
- `cotisation_impossible` : réglable par l'organisateur à la création de l'article. Seule la réservation directe est proposée.
- Le réglage organisateur n'est modifiable que tant qu'aucun invité n'a agi sur l'article. Dès la première action d'un invité, le mode est verrouillé définitivement, quel que soit le réglage.
- Sur-financement d'une cagnotte (contributions cumulées supérieures au prix affiché) : pas de plafond, pas de remboursement, le surplus est un bonus pour l'organisateur.
- Le reversement à l'organisateur peut se faire même si la cagnotte n'est pas financée à 100 %.

**Mode par défaut d'un nouveau cadeau : `cotisation_impossible` (« Réservation uniquement », 26 novembre 2026)** — décision utilisateur. Posé dans `createGiftItemCore` (`lib/create-gift-item.ts`), donc formulaire du site et extension navigateur. Le défaut en base (`'auto'`, migration 0002) n'a pas été changé ; l'organisateur peut toujours choisir un autre mode tant qu'aucun invité n'a agi.

## Gestion des articles par l'organisateur : modification et suppression (16 août 2026)

Aujourd'hui, la page de gestion (`/compte/evenements/[slug]`) permet seulement d'ajouter un article et de changer son `mode` (`ModeSelect`) — pas de modification ni de suppression. À ajouter :

- **Modifier** : titre, prix, image (pas l'URL source, pas le mode qui garde son propre sélecteur).
- **Supprimer** : retrait définitif de la liste.
- **Verrouillage** : dès que `status != 'disponible'` (un invité a réservé ou cotisé, même partiellement), l'article devient en lecture seule — ni modification ni suppression, cohérent avec le verrouillage déjà en place sur `mode` (voir "Règle de gestion : réservation vs cotisation par article" plus haut, trigger `gift_items_protect_mode`). Seule reste possible la consultation.
- Comme pour `mode`, ne pas se contenter d'un simple disabled côté UI : prévoir un trigger Postgres équivalent (ou étendre `protect_gift_item_mode`) qui bloque l'update des colonnes title/price_cents/image_url et le delete une fois `status` sorti de `disponible`, pour ne pas dépendre uniquement de la désactivation front.

## Identité visuelle (palette "chaleureuse", déjà validée)

- Corail `#E8734A` — couleur principale
- Jaune doux `#F5B942` — accent
- Crème `#FFF8F0` — fond
- Vert sauge `#8BA888` — secondaire (statut "disponible")
- Typographie : Quicksand (titres, arrondi/chaleureux) + Work Sans (corps de texte)
- Logo : wordmark "kdovie" en minuscules, pictogramme façon paquet cadeau (boîte corail, couvercle jaune, ruban crème, nœud en deux boucles vert sauge). SVG canonique, à réutiliser tel quel partout où le logo apparaît — ne pas réinventer un autre dessin :

```tsx
<svg viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <rect x="10" y="24" width="36" height="22" rx="2" fill="#E8734A" />
  <rect x="7" y="16" width="42" height="10" rx="2" fill="#F5B942" />
  <rect x="25" y="16" width="6" height="30" fill="#FFF8F0" />
  <path d="M28 16C28 16 20 16 17 12C15 9.5 17 6 20 6C24 6 28 12 28 16Z" fill="#8BA888" />
  <path d="M28 16C28 16 36 16 39 12C41 9.5 39 6 36 6C32 6 28 12 28 16Z" fill="#8BA888" />
</svg>
```

Déjà implémenté avec ce SVG exact dans `app/page.tsx`. Une version précédente (boîte + ruban + deux cercles, corail/crème uniquement) a été essayée puis écartée — ne pas y revenir.

Ces tokens sont déjà câblés dans `app/globals.css` (`@theme inline`) du projet starter — les réutiliser plutôt que d'en introduire de nouveaux.

**Spinner de chargement (17 août 2026, maquette Claude Design "Logo animé.dc.html")** : composant `components/ui/KdovieSpinner.tsx`, dérivé du SVG canonique ci-dessus — le logo reste fixe, un arc de ruban tourne autour en 1,4 s (plus lisible que faire tourner l'icône entière). Deux variantes de couleurs selon le fond du bouton : `variant="light"` (défaut, anneau sage, couleurs du logo inchangées, pour un fond clair) et `variant="dark"` (anneau et boîte crème, ruban corail, pour un fond plein corail). À réutiliser tel quel pour tout nouvel indicateur de chargement — ne pas réinventer un autre spinner. Utilisé sur les 8 boutons à état d'attente de l'app (voir composants `ConnexionForm`, `EnTeteListe`, `VisibiliteListe`, `GiftItemCard`, `AjouterArticleForm`, `PseudoCard`).

## Authentification

- Concerne uniquement les organisateurs — les invités n'ont jamais besoin de compte (réservation/cotisation anonymes, déjà acté dans le périmètre MVP)
- Méthode retenue : lien magique par email (passwordless) via Supabase Auth, pas de mot de passe à gérer
- Prévoir une table `profiles` (ou équivalent) liée à `auth.users` pour stocker les informations propres à l'organisateur au-delà de l'email (nom affiché, etc.)

## Modèle de données

Schéma complet dans `supabase/migrations/0002_events_gift_items.sql` — s'y référer telle quelle, ne pas improviser un autre schéma par-dessus.

- `profiles` : un par organisateur (migration 0001)
- `events` : événements d'un organisateur, `type` limité à naissance/anniversaire/mariage/noel/pot_depart/cremaillere/bapteme **ou NULL** (type facultatif, voir section "Recadrage" plus bas — migration à part de 0002, ne pas modifier 0002 déjà appliquée), `slug` unique pour l'URL publique, `status` = `brouillon` (défaut) ou `ouverte` (voir section "Statut de liste" plus bas)
- `gift_items` : articles d'un événement. `mode` = réglage organisateur (auto / cotisation_obligatoire / cotisation_impossible), `status` = état réel (disponible / reserve / cagnotte), `funded_amount_cents` = total public cotisé. Un trigger empêche de changer `mode` une fois `status` sorti de `disponible`
- `reservations` : une par article max (contrainte unique), écriture réservée au service_role
- `contributions` : détail des cotisations, statut pending/succeeded/failed, écriture réservée au service_role
- `organizer_stripe_accounts` : lien vers le compte Stripe Connect Express de l'organisateur, `payouts_enabled` reflète le statut KYC

Deux fonctions Postgres `security definer` à utiliser depuis les Route Handlers via le client `service_role` (jamais depuis le navigateur, jamais de logique de verrouillage dupliquée côté app) :
- `reserve_gift_item(gift_item_id, guest_name, guest_email)` — verrouille l'article en réservation directe, row lock atomique
- `confirm_contribution(contribution_id)` — à appeler depuis le webhook Stripe une fois le paiement confirmé, verrouille l'article en cagnotte et incrémente `funded_amount_cents`

Après avoir appliqué la migration, régénérer les types TypeScript (`supabase gen types typescript`) plutôt que de retyper le schéma à la main.

## Gabarits par type d'événement

Pas de contenu pré-rempli complexe pour le MVP — juste des catégories suggérées par type, utilisées comme filtres/tags à l'ajout d'un article (pas obligatoires). Le choix d'un type est lui-même facultatif au niveau de la liste (voir "Recadrage" ci-dessous) — quand aucun type n'est choisi, aucune catégorie suggérée n'est proposée par défaut à l'ajout d'article :

- `naissance` : Poussette & mobilité, Chambre & sommeil, Repas & allaitement, Vêtements, Éveil & jouets
- `anniversaire` : Idées cadeaux, Expériences, Livres & jeux
- `mariage` : Maison & déco, Voyage de noces, Expériences, Cagnotte libre
- `noel` : Idées cadeaux, Jouets, Gastronomie
- `pot_depart` : Cadeau collectif, Carte/mot, Cagnotte
- `cremaillere` : Déco, Cuisine, Jardin
- `bapteme` : Bijoux & souvenirs, Chambre, Livres

À garder en simples constantes côté app, facilement modifiables — ce n'est pas un système de contenu à sur-ingénierer.

## Recadrage : une liste n'est pas obligatoirement un événement daté et typé (16 août 2026)

Décision qui affine le modèle initial sans le remettre en cause sur le fond — à ne pas re-débattre, juste à implémenter :

- **Pas de renommage** *(décision initiale du 16 août — voir la mise à jour du 18 août dans "Terminologie : liste plutôt qu'événement" plus bas, qui la remplace pour les libellés UI uniquement)*. Le mot "événement" reste tel quel partout : table `events`, routes `/compte/evenements/...`, tous les libellés UI ("Vos événements", "Type d'événement"...). Seule la notion de date/type imposés change, pas la terminologie.
- **Date : déjà optionnelle, ne pas y toucher davantage.** Le champ `event_date` est déjà nullable en base et déjà marqué "optionnelle" dans `NouvelEvenementForm`. Il reste dans le formulaire de création, discret comme aujourd'hui — pas de retrait du formulaire, pas de mise en avant non plus.
- **Type : doit devenir optionnel.** Une liste peut exister sans catégorie d'événement précise ("juste une liste"). Implique :
  - Nouvelle migration (`0004_...`, ne pas modifier `0002_events_gift_items.sql` déjà appliquée) qui rend `events.type` nullable et ajuste le check constraint pour autoriser NULL en plus des 7 valeurs existantes.
  - Dans `NouvelEvenementForm` (`components/evenements/NouvelEvenementForm.tsx`), le `<select name="type">` ne doit plus être `required` ; prévoir une option explicite du type "Aucun type précis / liste simple".
  - Partout où `eventTypeIcon`/`eventTypeLabel` (`lib/event-types.ts`) sont appelés avec un `type` potentiellement `null` (dashboard `app/compte/page.tsx`, page de gestion `app/compte/evenements/[slug]/page.tsx`, et la page publique `/liste/[slug]` si elle affiche le type), prévoir un fallback générique (icône 🎁, libellé "Liste").
  - Les 7 gabarits existants restent valables quand un type est choisi — ils ne sont pas remis en cause, seulement rendus facultatifs.
- **Pas de notion de liste passée / en cours / à venir.** Ce regroupement temporel, évoqué dans le document de cadrage initial, n'a jamais été implémenté dans le code (le dashboard actuel est une liste plate triée par date de création) — ne pas l'introduire.

## Statut de liste : brouillon / ouverte (16 août 2026)

Notion absente du modèle initial, à implémenter en plus (et indépendamment) du recadrage type/date ci-dessus — répond au besoin de préparer une liste avant de la partager :

- Nouvelle colonne `events.status` : `text not null default 'brouillon' check (status in ('brouillon', 'ouverte'))`. Migration à part (`0005_...`, après la `0004` du recadrage type — ne pas fusionner les deux migrations, garder l'historique lisible).
- Une liste est créée en `brouillon` par défaut. L'organisateur ajoute/modifie des articles normalement en brouillon, aucune restriction côté gestion `/compte/evenements/[slug]`.
- Tant que `status = 'brouillon'`, la page publique `/liste/[slug]` n'affiche pas le contenu aux invités même s'ils ont le lien : message du type "Cette liste n'est pas encore ouverte" à la place du contenu — pas de fuite d'info sur les articles/prix. La policy RLS `events_select_public` reste `using (true)` (comportement déjà en place, ne pas y toucher) ; le filtrage se fait côté app dans la page `/liste/[slug]`, pas en RLS.
- L'organisateur passe explicitement une liste en `ouverte` depuis la page de gestion (nouveau bouton "Ouvrir ma liste aux invités"). Action réversible : il peut repasser une liste `ouverte` en `brouillon` à tout moment pour suspendre temporairement le partage — pas de verrouillage définitif comme pour le `mode` des `gift_items`.
- Le statut n'a aucun impact sur l'accès à la page de gestion organisateur (toujours accessible, brouillon ou ouverte), uniquement sur ce que voit un invité sur la page publique.
- Badge de statut à afficher sur le dashboard (`/compte`) et sur la page de gestion ("Brouillon" / "Liste ouverte").

## Page "Mon compte" (profil organisateur, 16 août 2026)

Le bloc "Mon compte" en haut à droite du dashboard (`app/compte/page.tsx`, ~ligne 172-180) est aujourd'hui un `<span>` non cliquable affichant le début de l'email en fallback (`nomAffiche`, ligne 67). À transformer en lien vers une nouvelle route `/compte/profil`.

Contenu de cette page, volontairement minimal pour le MVP :
- Email de l'organisateur, en lecture seule (pas de changement d'email prévu, l'auth est un lien magique)
- Pseudo (`profiles.display_name`) éditable — la colonne existe déjà en base (migration 0001), il ne manque que le formulaire pour l'écrire. Une fois enregistré, il doit remplacer le fallback "début de l'email" partout où `nomAffiche`/`display_name` est utilisé (dashboard, bloc "Mon compte")
- Bouton de déconnexion (réutiliser `components/auth/DeconnexionButton.tsx`)

Volontairement laissé de côté à ce stade (à ne pas ajouter maintenant) : export/suppression de compte RGPD (bon à avoir, backlog v2, pas bloquant pour le MVP), préférences de notification (rien de tel n'existe encore dans le produit).

**Statut du compte Stripe Connect (tâche #18, 17 août 2026)** : la connexion/l'onboarding Stripe Connect Express de l'organisateur vit sur `/compte/profil`, pas ailleurs — c'est un réglage au niveau du compte (1 compte Stripe Connect par organisateur, table `organizer_stripe_accounts` déjà 1:1 avec `profiles`), pas au niveau d'un événement individuel. Nouvelle carte sur cette page : bouton pour démarrer/reprendre l'onboarding Express (Account Link Stripe), statut affiché (non connecté / en attente de vérification / actif), cohérent avec `payouts_enabled`.

**Un organisateur est toujours un particulier, jamais une société** : l'appel de création du compte Stripe Connect Express doit fixer `business_type: 'individual'`, sinon Stripe présente par défaut un formulaire d'onboarding orienté entreprise (SIRET etc.) qui n'a pas de sens ici. Paramètre à poser dès la création du compte connecté, pas à laisser au choix de l'organisateur.

## Pseudo public sur la page liste (17 août 2026)

Décision tranchée : le pseudo de l'organisateur (`profiles.display_name`) doit être affiché sur la page publique `/liste/[slug]` (ex. "liste de thierry"), cohérent avec le texte déjà présent sur `/compte/profil` ("Choisissez un pseudo, il apparaît sur vos listes").

- Nouvelle policy RLS publique sur `profiles`, limitée à la colonne `display_name` uniquement (pas l'email, pas les autres champs) — migration à part, ne pas élargir l'accès au-delà de ce champ.
- Si `display_name` est vide (pseudo jamais renseigné), ne rien afficher plutôt qu'un fallback du type début d'email — cette info n'a pas à fuiter côté invité (contrairement au dashboard organisateur où ce fallback reste légitime).
- À câbler dans `/liste/[slug]` : jointure ou requête complémentaire vers `profiles` pour l'organisateur de l'événement.

**« Organisée par {prénom} » au lieu de « La liste de {prénom} » (28 novembre 2026, décision
utilisateur)** : convient aussi aux listes préparées pour quelqu'un d'autre (enfant, couple). Appliqué
sur `/liste/[slug]` (desktop et ligne meta mobile), le titre/description de la page et l'image de
partage (`opengraph-image`). Le prénom passe par `prenomAffiche` (`lib/prenom.ts`) : espaces retirés,
première lettre en majuscule.

## Routes (décisions prises au fil du développement, à ne pas redécider)

- `/compte` : dashboard organisateur, liste ses événements
- `/compte/profil` : page de profil organisateur — pseudo éditable, email en lecture seule, déconnexion (voir section "Page 'Mon compte'" ci-dessus)
- `/compte/evenements/nouveau` : création d'un événement
- `/compte/evenements/[slug]` : gestion d'un événement — filtre explicitement `organizer_id = user.id` en plus de la policy RLS (la lecture de `events` est publique par design, ce filtre applicatif évite qu'un organisateur atterrisse sur la page de gestion d'un événement qui n'est pas le sien en devinant un slug)
- `/liste/[slug]` : page publique de la liste, consultée par les invités sans compte, avec réservation en direct et synchronisation temps réel (tâches #16/#17) — n'affiche le contenu que si `status = 'ouverte'` (voir section "Statut de liste" ci-dessus)

## Parcours utilisateurs prioritaires

1. Organisateur : créer un compte → créer un événement → ajouter des articles → partager la liste
2. Invité : ouvrir le lien → consulter la liste → réserver un article ou cotiser → confirmer

## Scraping des métadonnées d'article (tâche #16)

- Le scraping se fait côté serveur uniquement (Route Handler ou Server Action) — jamais côté navigateur, à cause des restrictions CORS sur des domaines arbitraires.
- Librairie : `cheerio` pour parser le HTML récupéré.
- Ordre de priorité pour l'extraction :
  1. Données structurées JSON-LD de type `Product`/`Offer` (le plus fiable pour le prix)
  2. Balises Open Graph (`og:title`, `og:image`, `og:price:amount` / `product:price:amount`)
  3. Microdonnées schema.org (`itemprop="name"/"image"/"price"`)
  4. Repli Amazon (17 août 2026, aucune page produit Amazon n'expose JSON-LD ni Open Graph) : `#productTitle` pour le titre, `#landingImage`/`#imgTagWrapperId img` (attribut `data-a-dynamic-image` ou `src`) pour l'image. ~~Pas de repli prix pour Amazon~~ **Repli prix réactivé le 20 août 2026** (voir "Prix Amazon réactivé" plus bas) : liste de sélecteurs scopés au conteneur du prix principal ("buybox"), plutôt que le sélecteur générique non scopé qui causait le problème initial.
  5. `<title>` en tout dernier recours, pour le titre uniquement
  6. Si aucun prix trouvé : champ laissé vide, jamais de valeur inventée — l'organisateur le saisit à la main
- User-Agent réaliste sur la requête de fetch (certains sites bloquent les requêtes sans UA de navigateur), en-têtes `Accept`/`Accept-Language` complets (certains sites varient leur réponse selon ces en-têtes), timeout raisonnable (~8s), et dans tous les cas le formulaire doit rester utilisable manuellement si le scraping échoue ou timeout — ne jamais bloquer l'ajout d'un article sur l'échec du scraping.
- Hors périmètre de cette tâche, à ne pas anticiper : génération de lien d'affilié (tâche #19, le prix stocké est celui scrapé/saisi, le lien stocké est l'URL source telle quelle) ; boutons "réserver"/"cotiser" sur la page publique `/liste/[slug]` (tâches #17/#18, cette tâche affiche la liste en lecture seule avec le statut de chaque article).

### Relais de scraping via Hostinger — abandonné (17 août 2026)

Première tentative : utiliser l'hébergement Hostinger déjà payé par l'utilisateur (IP `213.130.145.175`, France) comme relais pour la requête sortante de scraping, afin de contourner le blocage des IP Vercel/AWS par les protections anti-bot (Cloudflare et consorts) de nombreux sites marchands. **Testé par l'utilisateur avec Claude Code, ne fonctionne pas** (l'IP Hostinger est également filtrée). Le code éventuellement déjà écrit pour ce relais est à retirer ou laisser de côté — ne pas poursuivre dans cette direction.

### Service de scraping tiers — ScrapingAnt (17 août 2026)

Décision retenue à la place : passer par ScrapingAnt (scrapingant.com), qui propose un palier gratuit permanent de 10 000 crédits/mois sans carte bancaire — suffisant pour démarrer sans frais, avec bascule vers un plan payant plus tard si le volume dépasse ce palier (pas à anticiper maintenant, même fournisseur, juste changer de plan).

- **Compte et clé API à créer par l'utilisateur lui-même** (Claude ne peut pas créer de compte à sa place) sur scrapingant.com, puis poser la clé en variable d'environnement Vercel (ex. `SCRAPINGANT_API_KEY`).
- Appel HTTP simple depuis la Server Action/Route Handler de scraping : `GET https://api.scrapingant.com/v2/general?url=<url encodée>&x-api-key=<clé>&browser=false`. Le paramètre `browser=false` est important : il évite le rendu JavaScript (inutile ici, JSON-LD/Open Graph sont déjà présents dans le HTML servi par la plupart des sites marchands) et ne consomme qu'1 crédit par requête au lieu de 10 — ça fait la différence entre ~10 000 et ~1 000 scrapes gratuits par mois.
- La réponse est le HTML de la page cible : **ne pas dupliquer la logique de parsing**, continuer à passer ce HTML dans `parseArticleMetadata` (`lib/scrape-article.ts`), source unique déjà en place.
- Fallback inchangé : si l'appel à ScrapingAnt échoue (crédits épuisés, timeout, erreur), retomber sur le comportement actuel (fetch direct depuis Vercel, puis champ vide si ça échoue aussi) — le formulaire doit toujours rester utilisable manuellement, ne jamais bloquer l'ajout d'un article.

## Réservation d'article par un invité (tâche #17)

- Bouton "Réserver" visible sur `/liste/[slug]` uniquement si `status = 'disponible'` et `mode != 'cotisation_obligatoire'`.
- Pour les articles en `cotisation_obligatoire`, ou déjà en `status = 'cagnotte'` : pas de bouton d'action pour l'instant, juste le badge de statut — la cotisation arrive avec la tâche #18, ne pas construire une UI de cotisation par anticipation.
- Formulaire invité minimal déclenché par le clic : prénom/nom (obligatoire), email (optionnel, sert à prévenir en cas d'annulation future).
- L'écriture ne passe jamais par un appel RPC direct depuis le navigateur : un Route Handler / Server Action utilise le client `service_role` (`lib/supabase/admin.ts`) pour appeler `reserve_gift_item`. Ça permet de garder une validation et une éventuelle limitation de fréquence côté serveur.
- Gérer proprement l'échec de la fonction (article déjà réservé entre-temps par quelqu'un d'autre, cas de double-clic simultané) avec un message clair à l'invité plutôt qu'une erreur brute.
- Synchronisation temps réel : la page publique s'abonne aux changements de `gift_items` via Supabase Realtime (`postgres_changes` sur UPDATE, filtré par `event_id`) pour refléter en direct une réservation faite par un autre invité pendant la consultation, sans nécessiter un rechargement manuel — c'est le mécanisme anti-doublon prévu dès le cadrage initial.

## Cagnotte et frais (tâche #18)

Compte Stripe créé par l'utilisateur, Connect activé en mode **marketplace** (le modèle Kdovie correspond à ce cas Stripe : paiements traités par Stripe directement au profit de l'organisateur, marchand officiel via `on_behalf_of` — pas le cas "plateforme SaaS" où chaque compte connecté encaisse pour son propre compte).

**Mode live depuis le 31 août 2026** — met à jour ce paragraphe, écrit à l'origine en mode test uniquement, ne pas se fier à une version antérieure de ce fichier si elle traîne ailleurs. Compte Stripe Prowebia activé en production (accompagné pas à pas dans la conversation de cadrage), clés `STRIPE_SECRET_KEY`/`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` posées sur Vercel en **deux entrées séparées par variable** : scope **Production** = valeurs `sk_live_.../pk_live_...`, scope **Preview** = valeurs `sk_test_.../pk_test_...` restées inchangées (même schéma de séparation que les variables Supabase, voir "Environnements dev/prod séparés" plus bas — la branche `dev`/les previews restent en clés de test, jamais mélangées aux vraies transactions). Nouveau webhook live créé (Stripe Dashboard > Workbench > Webhooks, périmètre "Votre compte", événement `checkout.session.completed`, URL `https://kdovie.com/api/webhooks/stripe`), `STRIPE_WEBHOOK_SECRET` posé sur Vercel en Production. **Décision assumée par l'utilisateur : la bascule en live n'a pas attendu le règlement du statut juridique** (objet social/RC Pro/CGV, voir "Pages légales" plus bas — toujours ouverts à ce jour) ; le risque business déjà documenté là-bas reste entier, c'est un choix de l'utilisateur en connaissance de cause, pas une résolution du sujet juridique. **Reste à faire, pas encore fait** : une vraie petite transaction test en conditions live pour valider toute la chaîne (Checkout → webhook → `confirm_contribution` → réception par le compte connecté) avant une annonce publique large — voir `checklist-mise-en-production.md` à la racine du repo, qui garde le détail pas-à-pas de cette bascule.

**Reversement automatique remplacé par un déclenchement manuel de l'organisateur (6 septembre 2026)** : le calendrier de virement par défaut décrit ci-dessus (automatique, quotidien) est remplacé par un virement déclenché explicitement par l'organisateur, article par article — **implémenté**, voir section dédiée "Reversement manuel de la cagnotte par article, initié par l'organisateur" plus bas pour le détail et les actions utilisateur restantes (migration `0025`, script de bascule des comptes existants, `CRON_SECRET`).

- Kdovie prend une commission de **1%** sur chaque contribution, prélevée via `application_fee_amount` de Stripe Connect (versée directement sur le compte Stripe de Kdovie, sans jamais transiter par un compte intermédiaire côté app — cohérent avec la contrainte ACPR déjà posée).
- Les frais de traitement Stripe (1,5% + 0,25€ pour une carte UE, 2,5% + 0,25€ hors UE) ne sont pas absorbés par Kdovie.
- L'organisateur choisit, au niveau de l'événement, entre deux modes (nouvelle colonne sur `events`, ex. `fee_mode` avec valeurs `frais_en_sus` / `frais_deduits`) :
  - **`frais_en_sus` (valeur par défaut)** : le montant que l'organisateur reçoit net correspond exactement au montant que l'invité choisit de cotiser (ex. l'invité choisit 20€ → l'organisateur reçoit 20€ net). Le montant réellement prélevé sur la carte de l'invité est majoré pour couvrir les frais Stripe et la commission Kdovie.
  - **`frais_deduits`** : l'invité paie exactement le montant choisi, l'organisateur reçoit ce montant diminué des frais Stripe et de la commission Kdovie de 1%.
- Formule pour le mode `frais_en_sus` (à calculer côté serveur avant de créer le PaymentIntent) :

  ```
  montant_prélevé = (montant_net_souhaité + frais_fixe_stripe) / (1 − taux_stripe − taux_kdovie)
  ```

  avec `taux_stripe = 0.015` et `frais_fixe_stripe = 0.25€` (hypothèse carte UE par défaut), `taux_kdovie = 0.01`. Ne jamais se contenter d'additionner naïvement les frais au montant net souhaité — Stripe prélève son pourcentage sur le montant total réellement facturé (qui inclut déjà la majoration), une simple addition sous-facture légèrement l'organisateur.
- Le réglage `fee_mode` est modifiable par l'organisateur à tout moment : il n'affecte que les contributions futures, pas de verrouillage nécessaire (contrairement au `mode` des articles qui se verrouille après action d'un invité).
- Afficher clairement à l'invité, avant paiement, le détail en mode `frais_en_sus` (ex. "20,00€ pour le cadeau + 0,75€ de frais = 20,75€ prélevés") pour éviter toute impression de frais cachés — sujet sensible sur de l'argent destiné à un cadeau.

## Bug frais Stripe absorbés par Kdovie au lieu de l'organisateur (19 août 2026)

Découvert en épluchant un vrai paiement de test sur le dashboard Stripe avec l'utilisateur : le détail d'une cotisation de 20,77 € ne montrait qu'une seule déduction, la commission Kdovie de 0,21 € (1 %) — aucune ligne pour les frais de traitement Stripe. Confirmé sur l'onglet "Frais perçus" du compte connecté : les 4 lignes correspondent exactement à 1 % de chaque paiement, rien d'autre.

**Cause identifiée, confirmée par la documentation Stripe officielle (`docs.stripe.com/connect/charges`)** : pour une **destination charge** (le type utilisé ici, via `transfer_data.destination`), Stripe prélève systématiquement ses propres frais de traitement sur le solde de la **plateforme**, quel que soit le réglage de `on_behalf_of` — citation exacte : *"Destination charges and separate charges and transfers typically use the platform's pricing plan and are assessed on the platform."* Le `on_behalf_of` change seulement le pays de règlement, le relevé bancaire, et le délai de versement — jamais qui paie les frais Stripe pour ce type de charge (seules les **direct charges** offrent ce choix). L'hypothèse posée dans la section "Cagnotte et frais" ci-dessus au moment de l'implémentation initiale était donc fausse.

**Conséquence financière concrète, vérifiée sur les 4 transactions de test** : Kdovie encaisse 1 % du montant prélevé via `application_fee_amount` (ex. 0,21 € sur 20,77 €), mais se fait ensuite prélever par Stripe des frais de traitement plus élevés (~0,56 € sur ce même paiement) directement sur le solde de la plateforme. **Résultat : Kdovie perd de l'argent sur chaque cotisation au lieu de gagner sa commission**, et l'organisateur reçoit plus que prévu (20,56 € au lieu des 20,00 € nets annoncés à l'invité).

**Piste de correction, à cadrer avant implémentation** (ne pas laisser Claude Code trancher seul, sujet financier) : `computeMontantOrganisateurCents` (`lib/fee-calculation.ts`) calcule déjà correctement ce que l'organisateur doit recevoir net. Le correctif le plus simple, sans changer de type de charge Stripe, consiste à envoyer à Stripe un `application_fee_amount` égal à `montantPreleveCents - computeMontantOrganisateurCents(montantPreleveCents)` (commission Kdovie + frais Stripe combinés) au lieu du 1 % seul actuellement envoyé dans `createContribution` (`app/liste/[slug]/contribution-actions.ts`) — la plateforme reçoit alors de quoi payer les frais Stripe qui lui seront prélevés et garde son vrai 1 % de marge, tandis que le compte connecté reçoit exactement le montant net déjà annoncé à l'invité. Alternative plus lourde : basculer sur des **direct charges**, qui permettent nativement de faire porter les frais Stripe par le compte connecté — pas retenue pour l'instant, changement d'architecture plus important pour un gain équivalent.

**Statut (19 août 2026) : corrigé et testé.** `createContribution` envoie désormais `application_fee_amount = montantPreleveCents - computeMontantOrganisateurCents(montantPreleveCents)`, exactement la piste ci-dessus. `computeApplicationFeeAmountCents`/`computeFraisStripeCents` inchangées, toujours utilisées telles quelles pour le détail des frais affiché à l'invité (`ContributionModal`), non concerné par ce bug.

Testé de bout en bout en clés de test Stripe :
- Formule vérifiée par script pour les deux `fee_mode` (généralise sans condition particulière, `computeMontantOrganisateurCents` se calculant à partir de `montantPreleveCents` dans les deux cas) : `frais_en_sus` (net 20,00 € → prélevé 20,77 € → `application_fee_amount` 0,77 €) et `frais_deduits` (net 20,00 € → prélevé 20,00 € → `application_fee_amount` 0,75 €).
- Test complet via l'app réelle (pas une réimplémentation du calcul) : `createContribution` appelé directement, vraie Checkout Session créée, paiement simulé jusqu'au bout par navigateur automatisé avec une carte de test. Le `PaymentIntent` résultant confirme `amount: 2077` / `application_fee_amount: 77`, exactement la valeur attendue. Vérifié sur le solde du compte connecté (`balanceTransactions.list` avec `stripeAccount`) : chaque paiement de 2077 apparaît avec `fee: 77`, `net: 2000` — l'organisateur reçoit désormais exactement le montant net annoncé à l'invité, plus aucun surplus.
- Webhook déclenché automatiquement par Stripe vers la prod (`kdovie.vercel.app`, déjà déployée) pendant ce test, confirmant `confirm_contribution` sans intervention manuelle — bon signe pour le pipeline complet, mais a aussi révélé au passage que `confirm_contribution` (fonction Postgres existante, hors périmètre de cette tâche) n'est pas idempotente : un second appel sur une contribution déjà `succeeded` réincrémente `funded_amount_cents` une deuxième fois. Repéré en rappelant la fonction manuellement par erreur pendant le test (webhook déjà passé par la prod) — état de test restauré à l'identique ensuite, mais à garder en tête si un rejeu de webhook Stripe survient un jour en conditions réelles.

**Point résiduel soulevé puis résolu (19 août 2026)** : sur cette transaction de test et sur un test ultérieur fait par l'utilisateur lui-même (10,00 € net → 10,51 € prélevés → 0,58 € de frais Stripe réels), le frais réellement prélevé dépassait largement l'hypothèse `TAUX_STRIPE = 0.015` (1,5 % + 0,25 €) — taux réel reconstitué à partir des deux transactions : **3,12 %**, quasi identique aux 3,15 % + 0,25 € que Stripe facture publiquement pour les "cartes internationales" (hors UE/UK). **Cause identifiée et confirmée par un test dédié** : la carte de test générique `4242 4242 4242 4242` utilisée dans les deux tests simule une carte **américaine** (confirmé par la doc officielle Stripe, `docs.stripe.com/testing`), donc facturée au tarif international plutôt qu'au tarif domestique UE. Un test refait avec la carte française dédiée (`4000 0025 0000 0003` / `pm_card_fr`) sur un montant de 10,51 € donne un frais réel de 0,41 €, quasi identique aux 0,4077 € prédits par `TAUX_STRIPE = 0.015` + 0,25 € — **hypothèse confirmée correcte, `TAUX_STRIPE` inchangée**. Le "déficit" observé était un artefact de la carte de test utilisée, pas un bug ni un mauvais taux dans le code. Pour tout futur test dont les montants doivent tomber juste, utiliser `pm_card_fr`/`4000 0025 0000 0003`, jamais `4242 4242 4242 4242`.

## Bug idempotence `confirm_contribution` (19 août 2026)

Découvert incidemment pendant le test du correctif frais Stripe (voir section précédente) : un webhook Stripe `checkout.session.completed` a atteint la prod pendant le test, `confirm_contribution` a ensuite été rappelée manuellement par erreur sur la même contribution — `funded_amount_cents` a été réincrémenté une seconde fois pour un seul paiement réel.

**Cause** : la fonction (`0002_events_gift_items.sql`) ne vérifie pas le statut de la contribution avant d'appliquer l'incrément — elle repasse `contributions.status` à `succeeded` et fait `gift_items.funded_amount_cents = funded_amount_cents + amount_cents` inconditionnellement, à chaque appel. Stripe documente explicitement qu'un même événement webhook peut être livré plusieurs fois (retry réseau, timeout côté récepteur) — ce n'est pas un cas exotique, le code doit le tolérer.

**Correctif** : nouvelle migration `0016_confirm_contribution_idempotent.sql`, `create or replace function public.confirm_contribution` avec une vérification en tête — si `v_contribution.status = 'succeeded'` déjà, retourner l'état actuel de `gift_items` sans réappliquer l'incrément ni retoucher `locked_at`. Pas de changement de signature, pas de changement d'appelant (`app/api/webhooks/stripe/route.ts` continue d'appeler la fonction telle quelle).

**Statut : corrigé, appliqué et testé.** Migration `0016_confirm_contribution_idempotent.sql` appliquée à la base distante. Testé par un vrai appel RPC (pas une réimplémentation) : une contribution de test insérée en base, `confirm_contribution` appelée deux fois de suite sur le même `p_contribution_id` — le premier appel incrémente `funded_amount_cents` de 1500 (le montant de test) et verrouille l'article en `cagnotte`, le second appel renvoie le même état sans réincrément (`funded_amount_cents` reste à 1500, pas 3000). État de test restauré à l'identique ensuite.

## Emails transactionnels (19 août 2026)

Chantier absent du périmètre construit jusqu'ici : le panneau "Inviter mes proches" existe visuellement (`/compte/evenements/[slug]`) mais n'envoie rien de réel (décision explicite du 16 août, voir plus haut). Au-delà de ça, aucun email n'est envoyé nulle part dans le produit sauf le lien magique de connexion, géré nativement par Supabase Auth avec un template générique.

**Fournisseur déjà tranché** : Resend (voir "Stack technique" en tête de fichier). `RESEND_API_KEY` réservée vide dans `.env.local` depuis le début du projet, jamais encore renseignée.

**Approche technique recommandée**, à confirmer/ajuster à l'implémentation plutôt qu'à figer ici dans le détail :
- Templates en React via `@react-email/components` (même éditeur que Resend, s'intègre nativement à `resend.emails.send`) plutôt que du HTML écrit à la main — cohérent avec le stack Next.js/React déjà en place, évite de maintenir deux systèmes de templating.
- Un composant de mise en page partagé (en-tête avec logo Kdovie, palette chaleureuse déjà validée, pied de page avec liens légaux) réutilisé par tous les emails plutôt qu'un design par email — même logique que `PageLegale`/`LiensLegaux` pour les pages web.
- Domaine d'envoi à vérifier dans Resend (enregistrements DNS SPF/DKIM à poser chez Hostinger, même registrar que pour `kdovie.com` — voir la procédure déjà suivie pour pointer le domaine vers Vercel). Adresse d'expédition à définir, ex. `Kdovie <hello@kdovie.com>` — à ajuster librement à l'implémentation.
- Emails strictement transactionnels (déclenchés par une action précise d'un utilisateur) — pas de newsletter, pas de digest, pas de marketing. Hors périmètre pour l'instant.

**Compte Resend à créer par l'utilisateur** (Claude ne peut pas créer de compte à sa place), clé posée en variable d'environnement Vercel une fois obtenue — même schéma que `SCRAPINGANT_API_KEY`/`AMAZON_ASSOCIATE_TAG`.

### Périmètre de ce chantier : noyau essentiel d'abord

Décision du 19 août 2026 avec l'utilisateur : ne pas tout construire d'un coup. Ce chantier couvre uniquement les quatre emails ci-dessous ; le reste (liste complète plus bas) est explicitement reporté à un chantier ultérieur, à recadrer le moment venu.

1. **Lien magique de connexion** (organisateur) — migré de Supabase Auth vers Resend pour la cohérence visuelle avec la charte Kdovie, plutôt que laissé au template générique de Supabase. Mécanisme : un Auth Hook Supabase (« Send Email Hook ») intercepte l'envoi natif et délègue à une route Kdovie qui construit l'email et l'envoie via Resend — à valider précisément à l'implémentation, l'API exacte des Auth Hooks Supabase n'a pas été vérifiée en détail ici.
2. **Invitation à consulter une liste** (invité) — déclenché par le clic sur "Envoyer" dans le panneau "Inviter mes proches" existant. Nouvelle Server Action qui envoie un email par destinataire saisi (pas un envoi groupé en copie, pour ne pas exposer les adresses des uns aux autres) avec le lien de la liste et le message personnalisable déjà prévu dans l'UI. Remplace l'état "Invitation envoyée" actuellement purement optimiste par un vrai envoi.
3. **Confirmation de réservation** (invité) — déclenchée après un appel réussi à `reserve_gift_item`, uniquement si `guest_email` a été renseigné (facultatif, voir "Ajustements listes publique et gestion"). Contenu : nom du cadeau, lien "aller l'acheter" (via `getAffiliateLink` si applicable, cohérent avec la tâche #19).
4. **Confirmation de cotisation** (invité) — déclenchée dans le webhook Stripe juste après un appel réussi à `confirm_contribution`, uniquement si `contributions.guest_email` est renseigné. Vient **en plus** du reçu de paiement automatique envoyé nativement par Stripe Checkout (les deux ne sont pas exclusifs) — celui de Kdovie permet d'inclure le nom du cadeau et le lien affilié "aller l'acheter", ce que le reçu Stripe générique ne fait pas.

### Hors périmètre de ce chantier (backlog, à recadrer plus tard)

Emails identifiés mais pas construits maintenant, dans un ordre d'utilité approximatif, à retrancher/réordonner à la prochaine session de cadrage :
- Email de bienvenue à la création d'un compte organisateur.
- Notification à l'organisateur qu'un invité a réservé un article.
- Notification à l'organisateur qu'une cotisation a été reçue (montant, cumul de la cagnotte).
- Notification à l'organisateur qu'une cagnotte est intégralement financée.
- Rappel à l'organisateur si l'onboarding Stripe Connect reste inachevé après un délai.
- Confirmation à l'organisateur qu'un reversement (payout) a eu lieu.
- Rappel aux invités à l'approche de la date de l'événement, si `event_date` est renseignée.

**Statut : implémenté et testé dans la mesure du possible sans compte Resend actif (19 août 2026).**

Les 4 emails du noyau essentiel sont codés : `lib/resend.ts` (client, même schéma que `lib/stripe.ts`), `lib/send-email.ts` (`sendTransactionalEmail`, échec silencieux et loggé si `RESEND_API_KEY` absente ou si l'appel Resend échoue — jamais d'erreur bloquante pour la réservation/cotisation/connexion), `components/emails/EmailLayout.tsx` (mise en page partagée, palette Kdovie) + 4 templates (`LienMagiqueEmail`, `InvitationEmail`, `ReservationConfirmeeEmail`, `CotisationConfirmeeEmail`), branchés respectivement sur : `app/api/auth/send-email/route.ts` (Auth Hook Supabase), `app/compte/evenements/[slug]/invite-actions.ts` (`sendInvitations`, remplace l'état optimiste de `VisibiliteListe`), `app/liste/[slug]/reservation-actions.ts` (après `reserve_gift_item`), `app/api/webhooks/stripe/route.ts` (après `confirm_contribution`).

Point 5 (lien magique) confirmé faisable : l'Auth Hook Supabase « Send Email » a une API stable et documentée (payload signé `standardwebhooks`, réponse HTTP 200 obligatoire même en cas d'échec interne pour ne pas bloquer la connexion), compatible avec le flux PKCE déjà en place (`signInWithOtp` + `exchangeCodeForSession`) puisqu'il n'intercepte que la composition/l'envoi de l'email, pas le mécanisme d'auth. Implémenté plutôt qu'écarté.

**`@react-email/components` marqué "no longer supported" par npm à l'installation** (Resend a consolidé vers un nouveau package unifié `react-email` v6+). Gardé volontairement : le nouveau package a des problèmes rapportés spécifiquement sur Vercel (taille de bundle +~80 Mo par fonction, déploiements qui restent bloqués silencieusement) alors que `@react-email/components` reste fonctionnel. Pas une faille de sécurité, une consolidation d'offre — à surveiller, pas urgent.

**Dette technique à reprendre plus tard (pas oubliée)** : migrer de `@react-email/components` vers le nouveau package unifié `react-email` v6+, une fois les rapports de bugs Vercel (bundle/déploiements bloqués) résolus côté Resend — à vérifier avant de s'y remettre, ne pas migrer tant que ce n'est pas confirmé stable sur Vercel.

**Testé réellement** : `npx tsc --noEmit`, `npm run lint`, `npm run build` propres (route `/api/auth/send-email` bien générée). Rendu des 4 templates vérifié visuellement (route de preview temporaire + capture d'écran Playwright, supprimée ensuite) — tous conformes à la charte, aucune erreur de rendu. Route `/api/auth/send-email` testée avec une charge utile signée synthétique (secret de test temporaire, `standardwebhooks` en local pour signer côté script comme le fait Supabase) : signature vérifiée avec succès, payload parsé, réponse 200 — confirme que la vérification cryptographique et le parsing fonctionnent de bout en bout côté Kdovie.

**Statut (19 août 2026) : les 4 emails du noyau essentiel sont en production et fonctionnels.** Compte Resend créé, `RESEND_API_KEY` posée sur Vercel, domaine `kdovie.com` vérifié. Hook Supabase « Send Email » activé (Auth > Hooks → `https://kdovie.vercel.app/api/auth/send-email`, secret posé dans `SUPABASE_SEND_EMAIL_HOOK_SECRET`) — lien magique testé en conditions réelles par l'utilisateur, fonctionnel. Plus aucune étape bloquante côté utilisateur pour ce chantier.

### Retouches sur les 4 templates après premier retour d'usage (19 août 2026)

- **Invitation** : objet dynamique `"{pseudo organisateur} vous envoie sa liste de cadeaux"` (repli `"On vous envoie une liste de cadeaux"` si aucun pseudo renseigné — même règle de non-fuite que le pseudo public sur `/liste/[slug]`), construit dans `sendInvitations` plutôt que dans le template. Message par défaut du panneau "Inviter mes proches" (`VisibiliteListe.tsx`) réécrit ; le template (`InvitationEmail`) préserve désormais les retours à la ligne (`whiteSpace: "pre-line"`) plutôt que du HTML brut dans un textarea en clair.
- **Confirmation de réservation et de cotisation** : objet et corps utilisent désormais `truncateTitle` (`lib/gift-item.ts`, coupe sur une limite de mot à ~60 caractères) — filet de sécurité pour les titres non raccourcis au scraping (saisie manuelle, articles anciens antérieurs au raccourcissement automatique du 18 août). Bouton principal ("Aller l'acheter" / "Voir le cadeau") passé du style secondaire (crème) au style principal (corail), cohérent avec le bouton de l'email d'invitation. Les deux précisent désormais sur quelle liste porte l'action ("sur la liste « X »").
- **Expéditeur** changé de `hello@kdovie.com` à `contact@kdovie.com` (`lib/resend.ts`) — la boîte `hello@` n'existe pas réellement, `contact@kdovie.com` est à la fois la boîte que l'utilisateur a effectivement créée chez Hostinger et l'adresse déjà utilisée dans les mentions légales/CGV.

### Annulation de réservation par l'invité (19 août 2026)

Nouvelle fonctionnalité, absente du périmètre initial des emails transactionnels — ajoutée à la demande de l'utilisateur en même temps que la confirmation de réservation, dont elle prolonge le lien "Annuler ma réservation". Concerne uniquement les réservations directes, jamais les cotisations (l'argent a déjà transité via Stripe, non annulable dans ce flux).

- **Migration `0017_cancel_reservation.sql`** (appliquée à la base distante le 19 août 2026) : nouvelle fonction `cancel_reservation(p_reservation_id uuid)` security definer (même schéma que `reserve_gift_item`/`confirm_contribution`) — pose `reservations.cancelled_at`, repasse `gift_items.status` à `disponible` (et `locked_at` à `null`) si l'article était bien encore au statut `reserve`. La colonne `cancelled_at` existait déjà dans le schéma d'origine (migration 0002) mais n'était utilisée nulle part jusqu'ici. La contrainte unique d'origine sur `reservations.gift_item_id` (un seul review par article) est remplacée par un index unique **partiel** (`where cancelled_at is null`), sans quoi une réservation annulée bloquerait indéfiniment toute nouvelle réservation sur le même article. `lib/supabase/types.ts` mis à jour à la main pour inclure cette fonction (même pratique que pour `is_priority`/`deleted_at`/`is_admin`, déjà présents dans les types avant l'application de leurs migrations respectives).
- **Lien d'annulation** dans l'email de confirmation de réservation : `${SITE_URL}/liste/[slug]/annuler/[reservationId]` — le token de sécurité est l'UUID de la réservation elle-même (non-devinable, jamais affiché ailleurs), même logique de "capacité par URL secrète" qu'un lien de désinscription classique, pas de compte invité à créer.
- **Nouvelle page publique** `/liste/[slug]/annuler/[reservationId]` (server component, pas de JS client nécessaire) : affiche le nom du cadeau et un bouton de confirmation (formulaire lié à une Server Action, pas de suppression sur un simple GET — un scanner de liens dans un client email ne doit jamais déclencher l'annulation). État "réservation introuvable/déjà annulée" si l'UUID ne correspond à rien ou si `cancelled_at` est déjà renseigné.
- **`app/liste/[slug]/cancel-reservation-actions.ts`** (`cancelReservation`) : appelle `cancel_reservation` via le client `service_role`, revalide les deux pages concernées, redirige vers `/liste/[slug]?annulation=succes`. `ListePubliqueClient` affiche un bandeau de confirmation sur ce paramètre, même mécanique que les retours `?cotisation=succes/annulee` de Stripe Checkout.
- **Testé** : build/tsc/lint propres ; rendu visuel vérifié par capture d'écran pour les deux états de la page (introuvable, et réservation active) ; `truncateTitle` vérifié unitairement sur plusieurs titres réels de la base. **Statut (19 août 2026) : flux complet validé en conditions réelles par l'utilisateur** (vraie réservation, annulation via le lien reçu par email, article revenu à `disponible`) — migration `0017` appliquée, plus rien de bloquant sur cette fonctionnalité.

## Email de bienvenue organisateur (19 août 2026)

Premier chantier du backlog "hors périmètre" listé dans la section "Emails transactionnels"
ci-dessus. Décision avec l'utilisateur sur le reste du backlog de cette section, à ne pas
redébattre :

- **Notifications organisateur (réservation reçue / cotisation reçue / cagnotte financée à
  100 %) : écartées, pas seulement reportées.** Contraires à la mécanique déjà en place ailleurs
  dans le produit (réservations et cotisations floutées par défaut, révélables seulement d'un
  clic — voir "Ajustements listes publique et gestion" ci-dessous) : l'organisateur est censé
  garder la surprise jusqu'à l'événement, une notification immédiate casserait ça. Ne pas
  reproposer ces 3 emails sans en rediscuter explicitement.
- **Rappel onboarding Stripe inachevé, confirmation de payout, rappel avant l'événement** :
  toujours au backlog, mais chantier à part — contrairement aux emails déjà construits
  (déclenchés par une action immédiate), ces 3-là nécessitent un déclenchement différé/planifié
  (cron), pas juste un événement applicatif.

**Implémentation** : email envoyé à la toute première connexion réussie d'un organisateur (pas à
la création du compte au sens strict — l'auth.users est créé dès la demande du lien magique,
avant toute vérification que l'email est bien le sien).

- **Migration `0018_profiles_welcome_email_sent_at.sql`** (écrite ; **appliquée depuis**, voir
  "État des migrations Supabase — historique non fiable" plus bas, confirmée dans la plage
  `0009` → `0023`) : nouvelle colonne `profiles.welcome_email_sent_at` (timestamptz, nullable). Choix
  délibéré plutôt qu'une heuristique sur `created_at`/`last_sign_in_at` du user Supabase (peu
  fiable selon le délai entre la demande du lien et son clic, et le Send Email Hook existant —
  qui intercepte déjà le lien magique lui-même — ne se déclenche qu'à la demande du lien, pas à
  la confirmation qu'il a été utilisé). `lib/supabase/types.ts` mis à jour à la main, même
  pratique que pour les colonnes des migrations précédentes pas encore appliquées.
- **`app/auth/callback/route.ts`** (`envoyerBienvenueSiPremiereConnexion`, appelée juste après un
  `exchangeCodeForSession` réussi, avant la redirection) : `update profiles set
  welcome_email_sent_at = now() where id = ... and welcome_email_sent_at is null returning id` via
  le client `service_role` — atomique et idempotent, un rejeu du callback (double clic, retour
  arrière du navigateur) ne renvoie jamais l'email deux fois. Si la ligne revient (première fois),
  envoi de l'email ; sinon rien. Comme les autres emails transactionnels, une erreur ici est
  loguée et avalée, ne bloque jamais la connexion.
- **`components/emails/BienvenueEmail.tsx`** : même `EmailLayout`/`emailStyles` que les 4 emails
  existants. Contenu volontairement court — la valeur du compte permanent multi-événements, le
  rappel que les proches n'ont pas besoin de compte, et **le rappel que les réservations restent
  floutées** (cohérent avec la décision ci-dessus d'avoir écarté les notifications immédiates) —
  puis un bouton vers la création de la première liste et un renvoi vers `/aide`.
- **Testé** : `tsc`/`lint` propres à l'écriture. Migration `0018` appliquée depuis (voir "État des
  migrations Supabase" plus bas) — le flux de bienvenue en conditions réelles n'a pas été revérifié
  spécifiquement après coup, mais plus rien ne le bloque techniquement.

## Ajustements listes publique et gestion (18 août 2026)

Série de retouches décidées après les premiers tests réels de la cagnotte, sur `/liste/[slug]` (page publique) et `/compte/evenements/[slug]` (gestion) :

**Priorité (organisateur uniquement)** : nouveau champ `gift_items.is_priority` (boolean, défaut `false`), réglable uniquement depuis la page de gestion — jamais visible ni signalé côté invité sur `/liste/[slug]`. Contrairement à title/price/image/description, ce champ n'est **pas** verrouillé par le trigger existant : l'organisateur peut le modifier même une fois l'article réservé/en cagnotte, puisque ça ne touche à aucune règle métier côté invité, juste à son propre classement visuel.

**Tri des articles (public et gestion, même logique des deux côtés)** :
1. D'abord tous les articles `is_priority = true` qui ne sont **pas** "terminés" (terminé = cagnotte finalisée ou article réservé) — tout en tête de liste, devant même les articles non-prioritaires disponibles. À l'intérieur de ce sous-groupe, garder l'ordre du point 2 ci-dessous.
2. Puis les articles non-prioritaires (ou prioritaires mais terminés — la priorité ne s'applique plus une fois terminé), dans cet ordre :
   - cadeaux non réservés (réservation directe possible, y compris les articles en mode `automatique` n'ayant encore reçu aucune action — même s'ils pourraient aussi recevoir une cotisation, ils comptent ici)
   - cagnottes non démarrées (mode `cotisation_obligatoire`, ou `automatique`, avec `funded_amount_cents = 0` — distinctes du groupe précédent uniquement par le fait qu'aucune réservation directe n'est possible dessus)
   - cagnotte démarrée (`status = 'cagnotte'`, `funded_amount_cents < price_cents`)
   - cagnotte finalisée (`status = 'cagnotte'`, `funded_amount_cents >= price_cents`)
   - cadeaux réservés (`status = 'reserve'`)

**Fond blanc vs atténué** : les 3 premiers groupes de la liste ci-dessus (non réservés, cagnottes non démarrées, cagnotte démarrée) restent sur fond blanc — tout ce qui reste actionnable pour un invité. Cagnotte finalisée et cadeaux réservés passent sur un fond atténué (non blanc), pour signaler visuellement "déjà réglé".

**Affichage du montant de cagnotte** : remplacer le texte "X % réunis" par le montant réel, ex. "150,00 € sur 500,00 €" — cohérent avec ce qui existe déjà côté gestion, à appliquer aussi sur la page publique. La barre de progression visuelle reste inchangée (toujours calculée en %, seul le texte à côté change).

**Floutage des participants, y compris cagnotte** : côté gestion uniquement, étendre le floutage déjà en place sur le nom du réservataire (révélable d'un clic) aux noms des contributeurs d'une cagnotte — même traitement pour les deux. Rien de tout ça côté page publique : un invité ne voit jamais aucun nom (ni le sien après action, ni ceux des autres), comportement déjà en place à ne pas changer.

**Titre de l'article cliquable** : sur les deux pages, le titre ouvre `source_url` dans un nouvel onglet (`target="_blank" rel="noopener noreferrer"`). Si `source_url` est vide (article en saisie manuelle, migration 0007), le titre reste simple texte, non cliquable.

**Après une réservation confirmée** : proposer un lien/bouton vers `source_url` (page produit chez le marchand) pour que l'invité puisse aller l'acheter — seulement si `source_url` est renseignée.

**Prénom/nom de l'invité devient optionnel** (réservation et cotisation) : aujourd'hui `not null` en base sur `reservations.guest_name` et `contributions.guest_name` — nouvelle migration pour rendre les deux colonnes nullable. Quand vide, afficher "Anonyme" partout où un nom serait montré (y compris une fois "révélé" via le floutage ci-dessus).

**Suppression de copie** : retirer la phrase "L'organisateur ne verra pas votre choix avant l'événement" du parcours de réservation/cotisation invité.

## Raccourcissement automatique du titre scrapé (18 août 2026)

Constat : certains sites (Amazon en particulier, mais pas uniquement) renvoient des titres produit très longs, bourrés de mots-clés SEO ("TV gratuite et en direct, télécommande vocale Alexa, alimentation via votre TV, configuration facile..."). Ça alourdit l'affichage partout où le titre apparaît (cartes, fil d'activité du dashboard, description de la ligne Stripe Checkout). Un raccourcissement automatique est nécessaire, en plus de (pas à la place de) la modification manuelle déjà possible.

- **Nouvelle colonne `gift_items.original_title`** (text, nullable) — conserve le titre brut tel que scrapé, pour un rappel au survol (voir plus bas). Reste `null` pour un article en saisie manuelle (rien à raccourcir, l'organisateur tape déjà son propre titre).
- **Heuristique de raccourcissement**, appliquée uniquement côté scraping (onglet "Par lien"), avant que le titre ne préremplisse le formulaire :
  1. Si le titre contient un séparateur assez tôt (" : " ou " | ", fréquent chez Amazon — le vrai nom du produit précède souvent) et que la portion avant ce séparateur fait entre ~15 et ~90 caractères, couper là.
  2. Sinon, tronquer à ~60 caractères sur une limite de mot (jamais couper au milieu d'un mot), en ajoutant "…".
  3. Le titre raccourci devient la valeur de `gift_items.title` (celle utilisée partout dans l'app) ; le titre brut original va dans `original_title`.
- **Titre complet accessible via "voir plus" (18 août 2026, révisé)** : pas d'infobulle native (`title=""`) — support erratique en lecteur d'écran (JAWS l'ignore sous Chrome/Firefox/Edge, doublon possible avec le nom accessible sous NVDA) en plus d'être inaccessible au clavier et au tactile. À la place, partout où le titre raccourci est affiché avec un `original_title` non vide, terminer par un contrôle "… voir plus" qui déplie le titre complet en place (dans la carte, sans élément flottant à positionner), avec un contrôle "réduire" pour revenir à la version courte. Exigences d'accessibilité, non négociables pour que ce soit un vrai progrès et pas juste un déplacement du problème :
  - Un vrai `<button type="button">`, jamais un `<span>`/`<a>` avec seulement `onClick` — focusable au clavier nativement, activable par Entrée/Espace sans JS supplémentaire.
  - `aria-expanded={déplié}` sur ce bouton, pour que l'état soit annoncé par les lecteurs d'écran.
  - Libellé accessible explicite sur l'action, pas seulement "…" visuel — ex. `aria-label="Afficher le titre complet"` / `"Réduire le titre"`, ou texte visible équivalent.
  - Composant réutilisable, état local simple (déplié/replié), pas de dépendance ajoutée. Rien à afficher si `original_title` est vide (article en saisie manuelle ou déjà assez court).
- **Pas rétroactif** : ne s'applique qu'aux nouveaux articles ajoutés à partir de maintenant. Les articles déjà en base ne sont pas retouchés — l'organisateur peut toujours les raccourcir à la main via l'édition existante s'il le souhaite.
- Le titre raccourci reste modifiable manuellement comme aujourd'hui (`GiftItemCard`) — ce raccourcissement automatique est un point de départ, pas une valeur figée.

**Statut (18 août 2026)** : les deux morceaux sont développés. Composant "voir plus" — `components/gift-items/TitreArticle.tsx` (bouton natif, `aria-expanded`, libellé accessible explicite, jamais imbriqué dans le `<a>` du lien produit), posé sur `GiftItemCard` et la carte de `ListePubliqueClient`. Heuristique de raccourcissement — `shortenTitle` dans `lib/scrape-article.ts` (fonction pure, testée unitairement sur des titres réels de la base : Echo Show 5, Fire TV Stick, aspirateur — coupe au séparateur ou troncature au mot le plus proche selon le cas), appliquée dans `scrape-action.ts` juste après `parseArticleMetadata`, propagée via un champ caché `original_title` dans `AjouterArticleForm` (vidé si l'organisateur bascule sur l'onglet "Saisie manuelle") jusqu'à `createGiftItem`. Migration `0013_gift_items_original_title.sql` écrite ; **confirmée appliquée dev + prod depuis** (voir "État des migrations Supabase — historique non fiable" plus bas, plage `0009` → `0023`) — le raccourcissement automatique et le bouton "voir plus" ont donc bien leur effet visible en production.

## Bloc "Ma cagnotte" sur /compte/profil (18 août 2026)

Renommer le titre du bloc Stripe Connect de "Cagnotte Stripe" à **"Ma cagnotte"**. Réécrire le texte d'explication pour clarifier, simplement et de façon rassurante, qu'un compte chez Stripe (notre partenaire de paiement) est nécessaire pour recevoir l'argent des cagnottes directement et en sécurité — ton chaleureux cohérent avec le reste du produit, pas de jargon technique (pas de "KYC", pas de "Connect Express").

## Suppression des fils d'ariane (18 août 2026)

Retirer les liens "← Retour à ..." (ex. "Retour à vos listes", "Retour au tableau de bord") sur toutes les pages du compte organisateur — la navigation du header suffit déjà, ce lien redondant est à supprimer partout où il apparaît.

## Terminologie : "liste" plutôt qu'"événement" (18 août 2026)

Décision qui remplace le choix du 16 août ("pas de renommage", voir section "Recadrage" plus haut) — mais seulement pour les **libellés visibles par l'utilisateur**, pas pour la couche technique :

- **Change** : tous les textes UI visibles ("Vos événements" → "Vos listes", "Type d'événement" → "Type de liste", "Nouvel événement" → "Nouvelle liste", "Mes événements" dans la nav → "Mes listes", etc.) — à passer en revue sur tout le produit, sauf si un terme reste plus juste dans son contexte précis (ex. "Anniversaire" reste un type de liste, pas à renommer).
- **Ne change pas** : le nom de la table `events`, les segments de route `/compte/evenements/...`, les noms de fichiers/variables/fonctions dans le code — renommer la couche technique serait un chantier disproportionné (migration de schéma, réécriture des routes) pour un gain purement cosmétique côté utilisateur. Cette couche interne reste "événement", conformément au principe "sauf si vraiment justifié" évoqué par l'utilisateur.

## Suppression d'une liste par l'organisateur (18 août 2026)

Nouvelle fonctionnalité, absente du périmètre initial. Contrairement à la fermeture d'une liste (`status = 'brouillon'`, réversible par l'organisateur, voir "Statut de liste" plus haut), la suppression est un **soft delete** : rien n'est jamais retiré en base, ni pour une liste vierge ni pour une liste avec de l'activité réelle (réservations, cotisations déjà payées via Stripe) — seule sa visibilité change. Ça évite le problème d'un hard delete sur des lignes `contributions` qui représentent de l'argent réellement transféré (traçabilité comptable, gestion d'un chargeback Stripe a posteriori).

- **Nouvelle colonne `events.deleted_at`** (timestamptz, nullable), indépendante de `status` (brouillon/ouverte garde son sens fonctionnel propre, la suppression est une dimension à part par-dessus). Nouvelle migration, ne pas mélanger avec une migration existante.
- **Déclenchée par l'organisateur**, sans condition sur l'activité de la liste (avec ou sans réservation/cotisation) — pas de distinction de cas à gérer côté UI/action serveur, `deleted_at` se pose dans tous les cas.
- **Dashboard organisateur (`/compte`)** : filtre `deleted_at is null`, une liste supprimée disparaît immédiatement de sa vue, comme n'importe quelle liste normale qui n'existerait plus pour lui.
- **Page publique `/liste/[slug]`** : si `deleted_at` est renseigné, basculer sur l'écran "liste introuvable" déjà existant (`not-found.tsx` du segment) — pas sur l'écran "pas encore ouverte", qui reste réservé au cas `status = 'brouillon'`. Un invité avec un ancien lien ne doit voir aucune différence entre "jamais existé" et "supprimée".
- **Slug retiré définitivement** : une fois une liste supprimée, son slug ne redevient jamais disponible pour une nouvelle liste — évite qu'un lien déjà partagé à des invités pointe un jour vers un contenu totalement différent. Contrainte à faire respecter à la création d'un événement (le check d'unicité de slug doit porter sur tous les événements, supprimés ou non, pas seulement sur `deleted_at is null`).
- **Irréversible pour l'organisateur** : il n'a lui-même aucun moyen de restaurer une liste supprimée — contrairement au toggle brouillon/ouverte. Seul le super-administrateur peut la lui rendre visible à nouveau (voir ci-dessous).
- **`gift_items`/`reservations`/`contributions`** : aucune colonne ni trigger à toucher, ces lignes restent intactes et inchangées, seule la liste parente devient invisible.

### Dashboard super-administrateur

- **Rôle admin** : nouvelle colonne `profiles.is_admin` (boolean, défaut `false`) plutôt qu'une simple vérification d'email codée en dur côté serveur — posée dès maintenant même s'il n'y a qu'un seul compte admin (le tien) aujourd'hui.
- **Nouvelle route protégée**, réservée aux comptes `is_admin = true` (vérification serveur, redirection ou 404 sinon) — emplacement à trancher à l'implémentation (ex. `/admin`), pas encore décidé dans le détail ici.
- **Périmètre pour cette tâche** : lister/consulter les listes supprimées (celles avec `deleted_at` renseigné, tous organisateurs confondus) **et** un bouton pour les restaurer (remet `deleted_at` à `null`, la liste redevient visible dans le dashboard de son organisateur d'origine). Pas de périmètre plus large pour l'instant (pas de vue globale sur tous les comptes/toutes les listes non supprimées, pas de statistiques) — à étendre plus tard si besoin s'en fait sentir.
- Lecture/écriture depuis cette route à faire via le client `service_role` (comme `reserve_gift_item`/`confirm_contribution`), avec le check `is_admin` fait côté serveur avant tout accès — jamais une policy RLS ouverte à `authenticated` sur les listes d'autrui.

## Liens d'affiliation (tâche #19, 18 août 2026)

Périmètre de lancement tranché avec l'utilisateur : **Amazon Associates uniquement** (amazon.fr — cohérent avec le marché français de Kdovie ; les autres places Amazon comme .com/.de ont des comptes Associates distincts, hors périmètre pour l'instant). Awin (Fnac et les autres enseignes du programme) reporté à plus tard. Les marchands sans programme détecté gardent un lien direct vers `source_url`, comme aujourd'hui.

- **Compte à créer par l'utilisateur** sur Amazon Partenaires (amazon.fr) — Claude ne peut pas créer de compte à sa place — pour obtenir un identifiant de suivi (tag, ex. `kdovie-21`). Clé posée en variable d'environnement Vercel, ex. `AMAZON_ASSOCIATE_TAG`, même schéma que `SCRAPINGANT_API_KEY`. Tant qu'elle n'est pas définie, lien direct utilisé sans erreur (repli déjà en place ailleurs dans le produit).
- **Mécanisme** : ajout du paramètre `tag=<AMAZON_ASSOCIATE_TAG>` à l'URL produit — pas de service tiers, pas de wrapper de redirection (contrairement à Awin, qui utilisera un lien de redirection le jour où il sera ajouté). Détection par nom de domaine (`amazon.fr` uniquement pour l'instant, pas les autres TLD Amazon — programme Associates distinct par marketplace).
- **Calculé à l'affichage, jamais stocké en base** : pas de nouvelle colonne sur `gift_items`. Le lien se génère à chaque rendu de page à partir de `source_url` (déjà stocké tel quel, sans les paramètres nettoyés au scraping — voir "Nettoyage de l'URL avant scraping" plus haut, qui ne concerne que la requête de scraping, pas ce qui est stocké). Cohérent avec la note déjà actée dans "Points d'attention techniques" ci-dessous (rafraîchir plutôt que générer une fois) — vrai par construction ici, rien n'est mis en cache.
- **Fonction pure partagée**, ex. `lib/affiliate-link.ts`, `getAffiliateLink(sourceUrl: string): string` — retourne l'URL avec le tag ajouté si le domaine est reconnu, sinon `sourceUrl` inchangée. Extensible plus tard (nouvelle entrée de config par domaine/programme) sans réécrire les appelants.
- **Uniquement sur les surfaces invité**, jamais côté organisateur : le titre cliquable et le lien "Aller l'acheter" sur `/liste/[slug]` passent par `getAffiliateLink`. Le titre cliquable sur `/compte/evenements/[slug]` (gestion) continue de pointer vers `source_url` brute — pas d'intention d'achat de l'organisateur sur sa propre liste, pas de raison de complexifier ce lien.
- **Conformité programme** (règle déjà actée dans le périmètre MVP : pas de redirection automatique, pas d'iframe, attribut nofollow) : ces liens restent de vrais `<a target="_blank">` déclenchés par un clic invité, jamais une redirection serveur automatique ni un iframe. `rel` passe de `noopener noreferrer` à `sponsored noopener noreferrer` sur les liens effectivement affiliés (valeur `sponsored`, recommandée pour les liens rémunérés, en plus de `noopener noreferrer`) — uniquement quand `getAffiliateLink` a transformé le lien, pas sur un lien direct sans programme reconnu.
- **Mention de transparence**, à côté des liens concernés sur `/liste/[slug]` : un texte court type "lien affilié — Kdovie peut percevoir une commission, sans coût supplémentaire pour vous". Pas encore tranché précisément en amont — texte à proposer à l'implémentation plutôt qu'à deviner définitivement, l'utilisateur pourra ajuster.

**Hors périmètre pour cette tâche** : Awin (Fnac et les autres enseignes du programme), toute autre place Amazon que `.fr`, une éventuelle interface d'administration pour gérer plusieurs programmes/identifiants — pas à anticiper maintenant, la fonction pure/config le permettra sans réécriture profonde le moment venu.

### Compte Partenaires Amazon refusé — `noreferrer` retiré (9 décembre 2026)

Amazon a bloqué le compte `prowebia-21` : « aucun ID de suivi […] nous n'avons pas été en mesure de
déterminer la source du trafic ». Vérifié sur une liste en prod : tous les liens cliquables portent
bien `tag=prowebia-21`. Cause probable : `rel="sponsored noopener noreferrer"` sur les liens
affiliés, qui supprime l'en-tête `Referer` (Amazon ne voit pas que le clic vient de kdovie.com).
Corrigé : `rel="sponsored noopener"` sur les liens affiliés (`TitreArticle`, « Aller l'acheter »),
`noreferrer` conservé sur les liens non affiliés. Avec `Referrer-Policy:
strict-origin-when-cross-origin` (en-têtes de sécurité), Amazon reçoit `https://kdovie.com/`.
Reste à faire par l'utilisateur : contestation (« Appel de compte rejeté ») ou nouvelle demande,
en donnant l'URL d'une liste publique avec des liens Amazon (la page d'accueil n'en contient aucun).

### Liens courts Amazon (6 décembre 2026)

Un lien de partage Amazon (`amzn.eu/d/…`, `amzn.to/…`, `a.co/…`) n'était pas reconnu par
`getAffiliateLink` (domaine ≠ `amazon.fr`) : aucune commission, et pas de Bright Data au scraping.
`lib/amazon-short-link.ts` (`normalizeProductUrl`) suit la redirection côté serveur et renvoie
`https://www.amazon.fr/dp/{ASIN}` (sans les paramètres de partage). Appelé dans `createGiftItemCore`
(formulaire du site et extension : c'est l'adresse résolue qui est stockée en `source_url`) et en tête
de `scrapeArticleUrl`. Échec de résolution → lien d'origine conservé, jamais de blocage de l'ajout.
Rattrapage : `scripts/resoudre-liens-courts-amazon.ts` (simulation par défaut, `--confirm`), lancé en
prod le 6 décembre 2026 : 1 cadeau corrigé, 0 restant.

## Pages légales : mentions légales, CGU, CGV (18 août 2026)

Déclenché par l'obligation Amazon Partenaires de mentionner "En tant que Partenaire Amazon, je réalise un bénéfice sur les achats remplissant les conditions requises" sur le site — mention distincte de celle déjà en place à côté de chaque lien affilié (`ListePubliqueClient.tsx`), qui elle reste où elle est (exigence de visibilité au moment du clic, ne peut pas être déplacée sur une page à part).

- **Trois pages nouvelles**, liées depuis le pied de page sur tout le site : `/mentions-legales`, `/cgu`, `/cgv`.
- **Identité de l'éditeur** (Prowebia, SASU au capital de 500 €, SIREN 992 497 891, RCS Amiens, siège 15 Rue du Bois 80540 Clairy-Saulchoix, président Thierry Lachat, TVA intracommunautaire FR18992497891) confirmée à partir du Kbis et des statuts constitutifs — Kdovie tourne sous cette même structure, pas d'entité à part.
- **Objet social à surveiller** : les statuts actuels ne mentionnent explicitement aucune activité de plateforme d'intermédiation/cagnotte — zone grise plutôt que blocage, mais une modification statutaire (décision de l'associé unique seul, cf. article 18 des statuts) est recommandée avant un vrai volume de cotisations. Action côté utilisateur, pas de dépendance technique.
- **RC Pro (MAIF) à étendre** : l'activité déclarée est "formateur en informatique / développeur / audit", pas la gestion d'une plateforme avec cotisations entre tiers — à signaler à l'assureur. Action côté utilisateur.
- **Contenu rédigé** : voir le brouillon partagé en conversation (mentions légales et CGU rédigés en premier jet, CGV volontairement laissé en page "en cours de rédaction" tant que le statut juridique — TVA déjà connue, mais médiation de la consommation non souscrite, politique de remboursement des cotisations et applicabilité du droit de rétractation encore à trancher — n'est pas stabilisé).
- **Hors périmètre pour cette tâche** : une politique de confidentialité RGPD dédiée (distincte des CGU) est nécessaire mais pas encore rédigée — à traiter séparément.
- Email de contact dans les mentions légales et le CGV : `contact@kdovie.com`.

## CGV : publication maintenant, sans attendre le médiateur de la consommation (6 septembre 2026)

Décision de l'utilisateur, en marge de "Pages légales" ci-dessus (qui laissait volontairement la page `/cgv` en "en cours de rédaction" tant que le médiateur de la consommation n'était pas souscrit) : **ne plus attendre**, publier une vraie page `/cgv` dès maintenant, avec une mention transitoire sur le médiateur plutôt qu'une page non rédigée.

- **Contexte factuel établi avec l'utilisateur avant cette décision** (pas un avis juridique, juste ce qui a été vérifié) : la mention du médiateur de la consommation (coordonnées + accès) est une obligation légale inconditionnelle (art. L.616-1/R.616-1 du Code de la consommation), sanctionnable par la DGCCRF jusqu'à 15 000 € pour une société — mais le coût de s'y conformer est modeste (de l'ordre de 50 à 100 € la première année selon le médiateur choisi, ex. CM2C, inscription en ligne via formulaire professionnel, attestation délivrée à la fin) et le risque réel d'être audité à ce stade (bêta fermée, faible volume) est jugé faible par l'utilisateur.
- **Une formule du type "médiateur en cours de désignation" ne met pas légalement en conformité** — clairement établi avec l'utilisateur, pas présenté comme une zone grise sûre. C'est un choix assumé en connaissance de cause (même catégorie de risque que l'objet social/RC Pro déjà documentés dans "Pages légales"), pas une solution qui ferme le sujet.
- **Mention transitoire à poser dans le texte des CGV**, à l'endroit où les coordonnées du médiateur seraient normalement données : *"Kdovie procède actuellement à la désignation d'un médiateur de la consommation conformément à l'article L.616-1 du Code de la consommation ; ses coordonnées seront ajoutées ici dès finalisation de cette démarche."* — à ajuster librement à l'implémentation, l'utilisateur pourra retoucher le wording.
- **Une fois l'utilisateur réellement inscrit auprès d'un médiateur** (démarche qu'il compte faire séparément, hors de ce chantier technique), cette phrase transitoire devra être remplacée par les vraies coordonnées (nom du médiateur, adresse, site web) — à traiter comme une simple mise à jour de contenu sur `/cgv`, pas un nouveau chantier.
- **Fait le 3 novembre 2026** : médiateur désigné = **Société de la Médiation Professionnelle** (`https://www.mediateur-consommation-smp.fr`, saisines : Alteritae, 5 rue Salvaing, 12000 Rodez — siège à Bègles). Coordonnées + préalable de réclamation écrite + délai d'un an posés dans `/cgv` §8 et `/mentions-legales` (section "Médiation de la consommation"), mention transitoire retirée.
- **Droit de rétractation : tranché le 6 septembre 2026, voir section dédiée "Droit de rétractation : renonciation expresse à la cotisation" plus bas** — ce n'est plus un point ouvert. La politique de remboursement, elle, était déjà actée ailleurs dans ce fichier ("pas de remboursement, pas de plafond", voir "Règle de gestion : réservation vs cotisation par article" en tête de fichier) et peut être reprise telle quelle dans les CGV.
- **Ne remplace pas la décision de fond sur l'objet social/RC Pro** (voir "Pages légales" et la checklist de mise en production) : ce sont des sujets distincts, cette section ne concerne que le contenu de `/cgv` et le point spécifique du médiateur.

**Fenêtre de cotisation compactée (28 novembre 2026)** : `ContributionModal` trop haute (1 217 px sur
un écran de 375×667, boutons hors d'atteinte). Montants suggérés et « Autre » sur une seule ligne,
coordonnées facultatives côte à côte, résumé des frais sur une ligne (« Détails » conservé), textes
resserrés, `max-h-[92dvh]` + défilement interne en filet de sécurité. Rien de retiré : case de
renonciation au droit de rétractation (texte légal inchangé), détail des frais et mention Stripe
restent. Mesuré : 614 px sur 375×667, 568 px sur 1280×720.

**Poignée des fenêtres mobiles fonctionnelle (28 novembre 2026)** : la barre en haut des fenêtres
« feuille » (réservation, cotisation, virement) n'était qu'un dessin, et glisser dessus faisait
défiler la page derrière. `components/ui/useFeuilleGlissable.tsx` (`useFeuilleGlissable` +
`PoigneeFeuille`) : glisser la poignée vers le bas ferme la fenêtre (> 90 px ou geste rapide), sinon
retour en place ; défilement de la page bloqué tant que la fenêtre est ouverte (`body` en
`overflow: hidden`), `overscroll-contain` sur la feuille. Poignée masquée sur ordinateur.

## Droit de rétractation : renonciation expresse à la cotisation (6 septembre 2026)

Dernier point ouvert pour un texte de CGV complet (voir section CGV ci-dessus). Décision de l'utilisateur : **option retenue = renonciation expresse**, pas la formulation "zone grise" plus légère envisagée en alternative — nécessite un vrai développement, pas seulement un texte.

- **Base légale** : art. L221-28 du Code de la consommation ([Légifrance](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000044563170)) — le droit de rétractation de 14 jours ne s'applique pas à une prestation de service pleinement exécutée avant la fin du délai, à condition que trois éléments soient réunis : (1) l'invité a donné un accord exprès et préalable pour que l'exécution commence immédiatement, sans attendre la fin du délai de rétractation, (2) il a expressément renoncé à son droit de rétractation, (3) il en a été informé avant paiement. Une cotisation Kdovie s'exécute quasi immédiatement (Stripe transfère à l'organisateur dès la confirmation du paiement, `transfer_data.destination`) — l'exception est donc pertinente, mais elle doit être déclenchée explicitement par ces trois conditions, jamais supposée acquise par défaut.
- **Sans ces conditions, le droit de rétractation s'applique en principe** même si l'argent a déjà transité côté Stripe — le problème pratique déjà identifié (remboursement impossible une fois l'organisateur payé) ne fait pas disparaître le droit légal en soi, d'où la nécessité de cette case plutôt que de l'ignorer.

### Ce qui doit être développé

- **Nouvelle case à cocher, non précochée par défaut**, dans le parcours de cotisation invité (`ContributionModal`, avant le déclenchement du paiement Stripe Checkout) — texte proposé, à ajuster librement à l'implémentation : *"Je demande que ma cotisation soit exécutée immédiatement et je reconnais qu'en la validant, je renonce à mon droit de rétractation de 14 jours applicable aux achats à distance."*
- **Validation bloquante côté client ET côté serveur** avant de créer la Checkout Session (`app/liste/[slug]/contribution-actions.ts`) — même principe que les autres validations déjà en place dans ce fichier (jamais une case cochée seulement côté UI sans re-vérification serveur, cohérent avec la règle déjà appliquée ailleurs dans le produit, ex. le trigger Postgres sur `mode`/`status`).
- **Trace de cet accord à conserver** : au minimum un horodatage de l'acceptation, idéalement stocké sur la ligne `contributions` elle-même (nouvelle colonne, ex. `retractation_renoncee_at timestamptz`) plutôt que déduit implicitement de l'existence du paiement — en cas de litige, il faut pouvoir prouver que la case a bien été cochée avant paiement, pas seulement que le paiement a eu lieu. Migration à prévoir, nom exact et modalités à trancher à l'implémentation.
- **CGV** : le texte doit refléter ces trois conditions explicitement (accord exprès à l'exécution immédiate, renonciation expresse au droit de rétractation, information préalable) — pas une simple mention en passant, puisque c'est précisément ce qui permet d'invoquer l'exception légale.
- **Hors périmètre pour cette tâche** : les réservations directes (sans paiement, pas de cotisation) ne sont pas concernées par le droit de rétractation au sens de cette exception — seul le flux de cotisation via Stripe Checkout est concerné.

**Statut : implémenté et testé dans la mesure du possible (6 septembre 2026).**

- **Case à cocher** (`components/gift-items/ContributionModal.tsx`) : `<input type="checkbox">` non précochée (`useState(false)`), texte du brief repris tel quel, posée entre le champ e-mail et le bouton "Continuer vers le paiement". `handleSubmitMontant` bloque tant qu'elle n'est pas cochée (`!montantValide || !retractationRenoncee` → `setTouched(true)` + message "Vous devez cocher cette case pour pouvoir cotiser").
- **Validation bloquante serveur** (`app/liste/[slug]/contribution-actions.ts`) : `createContribution` prend un 6ᵉ paramètre `retractationRenoncee: boolean` ; si `!== true`, retour `{ error: … }` **avant** toute requête Supabase ou appel Stripe — aucune Checkout Session n'est créée. Même patron que les autres gardes de ce fichier.
- **Traçabilité** : migration `0024_contributions_retractation_renoncee.sql` — colonne `contributions.retractation_renoncee_at timestamptz` (nullable ; lignes antérieures sans valeur, toute nouvelle cotisation en a forcément une). Horodatée à `new Date().toISOString()` dans l'`insert` de la ligne `contributions`, donc posée **avant** la création de la Checkout Session. `lib/supabase/types.ts` mis à jour à la main (même pratique que les migrations précédentes en attente). **À appliquer sur dev + prod par l'utilisateur.**
- **CGV** (`app/cgv/page.tsx`) : page complète rédigée (remplace le placeholder "en cours de rédaction"). Section 6 "Droit de rétractation" détaille explicitement les trois conditions (accord exprès à l'exécution immédiate, renonciation expresse, information préalable) ; section 5 "Exécution immédiate", section 7 "Absence de remboursement" (pas de remboursement, pas de plafond, surplus acquis à l'organisateur), section 8 avec la mention transitoire du médiateur reprise mot pour mot du cadrage.
- **Testé** : `tsc`/`lint`/`build` propres. Comportement de la case vérifié réellement (Playwright, page de prévisualisation temporaire supprimée ensuite) : non précochée au chargement, message bloquant affiché si on tente de payer sans cocher, message levé une fois cochée. Validation serveur vérifiée par inspection (garde de 3 lignes en tête de fonction).
- **Migration `0024` appliquée sur dev et prod par l'utilisateur.**
- **Validé en conditions réelles le 6 septembre 2026** : l'utilisateur a effectué un vrai test de paiement (vraie cotisation, vrai organisateur avec compte Stripe Connect actif) et confirmé que tout fonctionne — paiement, page CGV, et case de renonciation au droit de rétractation. Plus aucun point ouvert sur cette fonctionnalité.

## Reversement manuel de la cagnotte par article, initié par l'organisateur (6 septembre 2026)

Aujourd'hui, l'argent cotisé transite automatiquement du solde Stripe du compte connecté vers le compte bancaire de l'organisateur, selon le calendrier par défaut de Stripe (`payout_schedule.interval = "daily"` implicite — jamais réglé explicitement dans le code) : un premier délai de 7 à 14 jours (délai de risque standard Stripe pour un nouveau compte), puis un virement quotidien automatique tant qu'il y a un solde disponible. L'organisateur ne fait rien, l'argent arrive tout seul.

**Décision de l'utilisateur : remplacer ce mécanisme par un virement déclenché explicitement par l'organisateur**, article par article — un bouton "Me reverser cette cagnotte" sur chaque cadeau en cagnotte, avec popup de confirmation précisant le montant, puis message de validation avec le délai d'arrivée prévu.

### Base technique (vérifiée sur la documentation Stripe du jour, pas supposée)

- Stripe Connect expose un réglage **par compte connecté** : `settings.payouts.schedule.interval`, valeurs possibles `daily`/`weekly`/`monthly`/`manual`. En `manual`, Stripe ne vire plus jamais automatiquement — l'argent reste sur le solde du compte connecté jusqu'à ce qu'un virement soit déclenché explicitement via l'API Payouts (`stripe.payouts.create({ amount, currency }, { stripeAccount: <id du compte connecté> })`), la plateforme agissant "pour le compte de" l'organisateur via l'en-tête `Stripe-Account`.
- **C'est un réglage global par compte, pas par cagnotte** : pas de mode hybride natif ("cette cagnotte en manuel, celle-là en automatique") — passer un organisateur en manuel s'applique à tout son solde.
- `amount` est un montant libre en centimes, mais plafonné par le solde **disponible** (`available`, pas `pending`) du compte à l'instant de l'appel — sinon erreur `insufficient_funds`. Le solde réel s'obtient via `stripe.balance.retrieve({ stripeAccount })`, qui distingue `available`/`pending`.
- **Obligation de conformité à ne pas ignorer** : en mode manuel, Stripe impose qu'un virement ait lieu au moins tous les 90 jours pour un compte français (90 jours étant le plafond "tous pays sauf USA/Thaïlande") — c'est la plateforme (Kdovie), pas Stripe, qui porte la responsabilité de ne pas dépasser ce délai. Rien n'indique dans la documentation que Stripe déclenche lui-même un virement forcé à l'échéance — c'est un point de vigilance à construire côté Kdovie, pas un filet automatique fourni par Stripe.
- Délai d'arrivée d'un virement une fois créé : standard Stripe, généralement autour de **2 jours ouvrés** (à ne pas confondre avec les "Instant Payouts", option payante distincte pour un virement en quelques minutes — hors périmètre ici, pas demandée).

### Décisions actées avec l'utilisateur

- **Bascule en manuel pour tous les comptes organisateurs**, pas un choix laissé à l'organisateur — comportement global du produit, cohérent avec le fait que le bouton de reversement devient le seul déclencheur.
- **Filet de sécurité pour l'obligation des 90 jours : un email de rappel avant l'échéance** (pas de virement automatique forcé de secours). Risque assumé explicitement : si l'organisateur ignore l'email, le risque de dépassement du délai reste réel — pas de garde-fou automatique en plus, décision consciente de l'utilisateur, à documenter comme telle (même catégorie que les autres risques déjà assumés du projet, ex. objet social/RC Pro).

### Ce qui doit être développé

- **Bascule du réglage de payout** :
  - Pour les **nouveaux comptes** : poser `payout_schedule.interval: "manual"` dans `ensureOrganizerStripeAccount` (`lib/stripe-connect-account.ts`), au moment de `stripe.accounts.create`.
  - Pour les **comptes déjà onboardés** : script ponctuel (même famille que `cleanup-organizer.mjs`) qui parcourt `organizer_stripe_accounts` et appelle `stripe.accounts.update(id, { settings: { payouts: { schedule: { interval: "manual" } } } })` sur chacun — sans ce script, seuls les nouveaux comptes créés après le déploiement seraient en manuel, les comptes existants resteraient sur l'automatique par défaut. À exécuter une fois sur dev puis sur prod, pas seulement écrit.
- **Comptabilité interne par article** (le point le plus délicat) : le solde Stripe est fongible au niveau du compte entier, pas réparti par cagnotte — Kdovie doit donc suivre lui-même combien a déjà été reversé pour chaque article. Nouvelle table `gift_item_payouts` (`gift_item_id`, `stripe_payout_id`, `amount_cents`, `created_at`) plutôt qu'une simple colonne cumulative — garde une vraie trace par virement, cohérent avec la pratique déjà en place dans ce produit de conserver un historique plutôt qu'un total opaque (ex. `contributions`). "Montant restant à reverser pour cet article" = `funded_amount_cents(article) − somme(gift_item_payouts pour cet article)`.
- **Bouton "Me reverser cette cagnotte"** sur `GiftItemCard` (page de gestion `/compte/evenements/[slug]`), visible uniquement si l'article est en `status = 'cagnotte'`, que le montant restant à reverser (calcul ci-dessus) est `> 0`, et que le compte Stripe de l'organisateur est actif.
- **Popup de confirmation**, montant calculé comme `min(montant_restant_a_reverser_pour_cet_article, solde_disponible_du_compte)` :
  - Si ce montant est inférieur au montant restant théorique (parce qu'une autre cagnotte du même organisateur a déjà puisé dans le même solde, ou qu'une partie des fonds n'est pas encore disponible/compensée par Stripe), l'expliquer clairement dans la popup — même exigence de transparence que le détail des frais déjà affiché à l'invité (voir "Cagnotte et frais") : ex. *"X € sur Y € cotisés peuvent être reversés maintenant. Le reste (Z €) est en cours de compensation et sera disponible d'ici quelques jours."*
  - Si le montant disponible est nul, ne pas proposer un clic qui échouerait — bouton désactivé avec message explicite plutôt qu'une erreur Stripe brute.
  - Bouton "Confirmer le virement" → nouvelle Server Action qui **recalcule le montant côté serveur** avant d'appeler l'API (jamais confiance dans une valeur venue du client, même principe que partout ailleurs dans ce produit), puis `stripe.payouts.create(...)`, puis insertion de la ligne `gift_item_payouts`.
- **Message de validation après le clic** : montant réellement viré + délai indicatif, formulé prudemment (pas une promesse ferme) — ex. *"Virement de X € lancé — il devrait arriver sur votre compte bancaire sous 2 jours ouvrés."*
- **Badge sur `GiftItemCard`** : montant déjà reversé sur le total cotisé (ex. "150,00 € déjà reversés sur 200,00 €"), pour que l'organisateur voie l'état sans avoir à rouvrir la popup.
- **Email de rappel (filet 90 jours)** : nouveau template email (même schéma `EmailLayout`/`emailStyles` que les emails existants), déclenché par une tâche planifiée (cron) qui repère les comptes organisateur avec un solde Stripe disponible non nul depuis plus longtemps qu'un seuil (ex. 70 jours) sans virement récent. Nécessite de connaître la date du dernier virement effectif par compte — soit via l'API Stripe (liste des payouts du compte connecté), soit via une nouvelle colonne `organizer_stripe_accounts.last_payout_at` mise à jour à chaque virement réussi (plus simple à interroger que de rappeler Stripe à chaque exécution du cron).

### Hors périmètre pour cette tâche

- Instant Payouts (option payante Stripe pour un virement en quelques minutes) — pas demandé, backlog possible si l'utilisateur veut accélérer l'arrivée des fonds plus tard.
- Virement automatique de secours au-delà de l'email de rappel — décision explicite de l'utilisateur de ne pas en construire un pour l'instant (voir "Décisions actées" ci-dessus).
- Reversement partiel à montant libre saisi par l'organisateur — pour cette première version, le bouton propose le montant calculé (plafonné par le disponible), pas un champ de saisie libre. À reconsidérer plus tard si l'utilisateur le demande.

**Statut : implémenté le 6 septembre 2026, testé dans la mesure du possible.**

- **Bascule payout manuel** :
  - Nouveaux comptes : `settings.payouts.schedule.interval: "manual"` posé dans `stripe.accounts.create` (`lib/stripe-connect-account.ts`).
  - Comptes existants : `scripts/basculer-payouts-manuel.mjs` (dry-run par défaut, `--confirm` pour appliquer ; lit `.env.local`, override possible en ligne pour viser la prod). Dry-run vérifié : liste bien les comptes, saute ceux déjà en manuel ou inaccessibles. **Basculé le 7 septembre 2026** : un seul compte Stripe Connect existait en prod (pas de compte dev à traiter séparément à ce stade) — l'utilisateur l'a basculé directement dans le dashboard Stripe (`settings.payouts.schedule.interval = "manual"`) plutôt que via le script, résultat équivalent. Plus rien en attente sur ce point ; le script reste disponible pour tout futur compte existant qui échapperait au réglage posé à la création (`ensureOrganizerStripeAccount`).
- **Migration `0025_gift_item_payouts.sql`** : table `gift_item_payouts` (`gift_item_id`, `stripe_payout_id` unique, `amount_cents`, `created_at`), RLS lecture pour l'organisateur propriétaire (même schéma que `contributions_select_organizer`), écriture service_role only. + colonnes `organizer_stripe_accounts.last_payout_at` / `last_payout_reminder_at`. `lib/supabase/types.ts` mis à jour à la main. **À appliquer par l'utilisateur (dev + prod).**
- **Reversement** : `app/compte/evenements/[slug]/reversement-actions.ts` → `reverserCagnotteArticle(giftItemId, slug)`. Re-vérifie session + propriété de la liste + `status = 'cagnotte'` + compte Stripe actif. Recalcule **côté serveur** `montantRestant = funded_amount_cents − Σ(gift_item_payouts)` puis `montant = min(montantRestant, solde disponible EUR)` (`stripe.balance.retrieve`, `available` seulement). `stripe.payouts.create(..., { stripeAccount })`, insertion `gift_item_payouts`, `last_payout_at = now()`. Échec d'insertion après virement réussi → loggé pour rattrapage manuel (jamais avalé).
- **UI (`GiftItemCard` via `GiftItemsList` + page)** : bouton « Me reverser cette cagnotte » (vert sauge) sur chaque article `status = 'cagnotte'` avec montant restant > 0 et compte Stripe actif. La confirmation se fait dans une **modale** (`components/gift-items/ReversementModal.tsx`, même habillage que `ReservationModal`/`ContributionModal` — retour d'usage du 6 septembre, la première version était un panneau inline dans la carte) : montant qui sera viré + explication si plafonné par le disponible (« Le reste (X €) n'est pas encore disponible… »), puis vue « succès » dans la même modale (« Virement de X € lancé — sous 2 jours ouvrés »). Le `mode = "reversing"` de `GiftItemCard` ne sert plus qu'à afficher la modale et geler le glisser-déposer. Badge « X € déjà reversés sur Y € cotisés » sous la barre de cagnotte. Le solde Stripe est lu **une fois** par chargement de page (fongible au niveau du compte), passé à toutes les cartes.
- **Email de rappel (filet 90 jours)** : `components/emails/RappelReversementEmail.tsx` + route cron `app/api/cron/rappel-reversement/route.ts` (déclarée dans `vercel.json`, `0 8 * * *`). Parcourt les comptes actifs sans virement (`last_payout_at`) depuis > 70 jours et sans rappel (`last_payout_reminder_at`) depuis > 14 jours, vérifie un solde Stripe non nul, envoie l'email, met à jour `last_payout_reminder_at`. Auth par `Authorization: Bearer $CRON_SECRET` si la variable est posée. **`CRON_SECRET` posée sur Vercel (Production) le 7 septembre 2026.** **Cron confirmé actif** : capture d'écran Vercel → Observability → Cron Jobs du 7 septembre 2026, route `/api/cron/rappel-reversement` bien enregistrée (`0 8 * * *`, scope Production, 1 invocation sur les 12 dernières heures, P75 1,29 s — pas d'erreur visible sur cette exécution). **Reste à confirmer** : que cette exécution a réellement identifié un compte concerné et envoyé l'email de rappel (le tableau de bord montre juste que la route s'exécute sans erreur, pas son résultat métier) — à vérifier via les logs de fonction Vercel ou en conditions réelles avec un compte organisateur au solde disponible non nul depuis > 70 jours sans virement. **Non testable pour l'instant (7 septembre 2026)** : les comptes Stripe Connect existants n'ont que quelques jours d'ancienneté — le seuil de 70 jours sans virement ne peut mécaniquement pas être atteint avant plusieurs semaines. Pas un point bloquant ni un bug, juste une vérification à reporter naturellement dans le temps. Revenir dessus une fois qu'un compte réel dépasse ce délai sans reversement.
- **Testé** : `tsc`/`lint`/`build` propres. Rendu du bouton, du badge « déjà reversé » et du panneau de confirmation (montant plafonné + non plafonné) vérifié par capture (page de prévisualisation temporaire, supprimée). Script `basculer-payouts-manuel.mjs` exécuté en dry-run. **Pas exercé en conditions réelles** : le virement Stripe lui-même (`payouts.create`) et le cron nécessitent un compte connecté onboardé avec un solde disponible — à vérifier par l'utilisateur après application de la migration et exécution du script de bascule.

## Clôturer une cagnotte (27 novembre 2026)

Constat de l'utilisateur : une fois qu'un invité a cotisé, l'organisateur ne pouvait plus arrêter
les cotisations sur un cadeau (verrouillé, « Je cotise » affiché indéfiniment). Décision : bouton
**« Clôturer la cagnotte »**, réversible (« Rouvrir la cagnotte »).

- Migration `0030_gift_items_contributions_closed.sql` : `gift_items.contributions_closed_at`
  (timestamptz, nullable). Hors trigger `protect_gift_item_mode` (le cadeau est déjà verrouillé).
- `setCagnotteCloturee(itemId, cloturee, slug)` (`gift-item-actions.ts`) : propriétaire + `status =
  'cagnotte'` uniquement. Garde-fou serveur dans `createContribution` : refus si clôturée. Une
  Checkout Session déjà ouverte avant la clôture peut encore aboutir (paiement accepté).
- `GiftItemCard` : bouton + confirmation, badge « Cagnotte clôturée ». Page publique : plus de « Je
  cotise », encart « Cagnotte terminée », carte atténuée (`estAttenue`). Exclue de la fenêtre
  « Activez votre cagnotte ». Le virement vers le compte bancaire reste possible.
- Aucun remboursement (CGV inchangées). Piste 2 non faite : « Retirer de la liste » (masquer un
  cadeau à cotisation sans effacer la trace du paiement).

## Backlog produit : pages "À propos", "Aide" (19 août 2026)

Constaté en vérifiant la cohérence de la page d'accueil : le pied de page (`components/accueil/AccueilClient.tsx`) contient des liens "À propos" et "Aide" qui ne mènent nulle part (`href="#"`), en plus des trois pages légales déjà construites (mentions légales, CGU, CGV) et du lien "Confidentialité" — celui-ci restera un lien mort tant que la politique de confidentialité RGPD elle-même n'est pas rédigée (déjà noté comme hors périmètre dans "Pages légales" ci-dessus). Décision du 19 août 2026 : reporté, à recadrer plus tard (contenu à définir : une vraie page "À propos", une FAQ/aide dédiée ou un renvoi vers `contact@kdovie.com`) — ne pas construire ces pages sans en rediscuter d'abord.

## Refonte mobile de la page publique (20 août 2026)

Import du mockup Claude Design "Liste publique mobile v2.dc.html" (projet "Kdovie, plateforme de listes cadeaux"), implémenté uniquement pour l'affichage mobile — le desktop (`sm:` et plus, ≥640px) reste rigoureusement inchangé. Les deux versions cohabitent dans le même DOM via des classes `sm:hidden`/`hidden sm:flex` plutôt qu'une détection JS de la largeur d'écran (évite tout mismatch d'hydratation).

- **`app/liste/[slug]/page.tsx`** : en-tête responsive (logo 30px au lieu de 38px, sous-titre "Un seul compte..." masqué, padding resserré) — uniquement le bloc logo, `NavConnecte` inchangé (hors périmètre de ce mockup, qui ne modélise pas le cas organisateur connecté).
- **`components/gift-items/ListePubliqueClient.tsx`** : bloc de résumé de liste et grille de cartes entièrement dupliqués en deux versions (desktop inchangée, mobile nouvelle) plutôt que fusionnés avec des classes conditionnelles ligne à ligne — les deux présentations sont trop différentes (cartes en ligne blanches vs cartes plein format avec photo/dégradé) pour partager un seul balisage sans complexifier inutilement. Les deux versions itèrent le même tableau `sorted` (tri, priorité, floutage identiques) et calculent les mêmes variables d'état par article (`canReserve`/`canContribute`/`isTaken`/`rienDisponible`) — seule la présentation change, aucune divergence fonctionnelle entre les deux tailles d'écran.
- **Cartes mobiles, révisées une seconde fois (v3, toujours le 20 août 2026)** : la première version ("poster", v2 — photo plein format en fond, dégradé sombre, texte clair en surimpression) a été remplacée par une carte plus classique, plus proche du langage visuel desktop — bandeau photo/teinte de secours à hauteur fixe (230px) en haut, contenu en dessous sur fond blanc avec texte sombre (titre `#4A3529`, prix `#C0512A`), barre de cagnotte en vert sauge au lieu du jaune. Seule la mise en page verticale distingue encore vraiment le mobile du desktop, plus la palette de couleurs. Les 4 états réels du produit (réserver, cotiser, déjà réservé, cagnotte pas encore possible faute de compte Stripe) restent identiques à la version desktop, inchangés par cette révision — seul l'habillage de la carte a changé, pas la logique ni les props qu'elle consomme.
- **Modales (réservation et cotisation)** : passent en feuille ("bottom sheet") sur mobile — ancrées en bas de l'écran, coins arrondis uniquement en haut, poignée de glissement — via des classes `sm:` sur le même composant plutôt qu'un doublon, le contenu du formulaire étant identique aux deux tailles.
- **Écarts corrigés par rapport au mockup**, ce dernier datant d'avant plusieurs décisions produit plus récentes déjà actées dans ce fichier — implémenté avec le comportement réel, pas celui du mockup :
  - Le champ e-mail du formulaire de réservation reprenait l'ancien texte ("Uniquement pour recevoir la confirmation...") — remplacé par le texte actuel sur l'annulation de réservation (voir "VisibiliteListe" plus haut).
  - La phrase "L'organisateur ne verra pas votre choix avant l'événement" avait été retirée du parcours invité le 18 août — pas réintroduite.
  - Le paragraphe de pied de page du mockup ("Une réservation par erreur ? Écrivez à Thierry...") nommait l'organisateur en dur et décrivait un contact manuel par e-mail — supprimé : l'app sert plusieurs organisateurs différents (pas seulement Thierry), et l'annulation en libre-service par lien e-mail existe déjà (voir "Annulation de réservation par l'invité", 19 août 2026).
  - Le mockup ne modélise pas le `mode`/statut Stripe des articles (toutes ses cotisations sont de simples affichages non cliquables) — la version implémentée réutilise la vraie logique `canReserve`/`canContribute` déjà en place, y compris le bouton "Je cotise" fonctionnel (pas un texte de remplissage).

**Testé** : `tsc`/`lint`/`build` propres. Rendu vérifié par capture d'écran à 390px (liste, les deux modales) et à 1280px (non-régression desktop, pixel identique à avant) avec des données bouchon couvrant les 4 états (disponible + prioritaire, réservé, cagnotte en cours, cotisation obligatoire) — tri et logique de bouton confirmés corrects sur les deux tailles.

## Backlog produit : QR code imprimable et personnalisé (20 août 2026)

Reporté, à ne pas commencer maintenant — noté suite à une discussion sur la meilleure façon pour un organisateur de diffuser le lien de sa liste. Conclusion de cette discussion : l'email d'invitation et le lien copié restent le canal principal (déjà construits), le QR code (`VisibiliteListe.tsx`, généré aujourd'hui via `api.qrserver.com`, affiché en HTML uniquement) prend surtout sa valeur comme pont vers le support physique — faire-part, affichette posée sur une table le jour J. Trois pistes identifiées pour mieux servir cet usage, à recadrer plus précisément le moment venu :

- **QR code imprimable** : aujourd'hui juste affiché à l'écran, pas d'export en bonne résolution. Ajouter un moyen de le télécharger (PNG/SVG) en qualité suffisante pour une impression sur un faire-part ou une affichette, pas seulement pour un écran.
- **Logo Kdovie au centre du QR code** : `api.qrserver.com` ne le permet pas nativement — nécessiterait soit un autre service, soit une génération maison (ex. librairie `qrcode` + overlay du logo canonique en niveau de correction d'erreur élevé pour rester scannable).
- **Mockup marketing du QR code glissé entre la coque et le téléphone** : pas une fonctionnalité du produit lui-même, mais un visuel illustrant un usage concret (le QR imprimé en petit format, glissé derrière la coque, toujours à portée de main pour le montrer/le faire scanner sans ouvrir l'app) — utile pour une image de communication (ex. post LinkedIn/Instagram via le skill `community-manager`) plutôt que pour le code du produit.

## Dashboard super-administrateur — CRUD organisateurs (20 août 2026)

Extension du dashboard admin existant (`/admin`, listes supprimées) avec un CRUD organisateurs, sur demande explicite de l'utilisateur. Deux points tranchés avec lui avant l'implémentation, à ne pas redébattre :

- **Pas de création de compte depuis ce dashboard.** Un organisateur se crée toujours lui-même via le lien magique, comme aujourd'hui.
- **Pas de suppression réelle depuis ce dashboard.** À la place, une désactivation réversible (`profiles.disabled`, migration `0019_profiles_disabled.sql`, **appliquée depuis sur les deux bases**, voir "Statut migration" plus bas dans cette même section) qui bloque la connexion sans rien supprimer. `cleanup-organizer.mjs` reste le seul moyen de suppression réelle et irréversible, réservé à un usage manuel en ligne de commande.

**Implémentation** :
- **`app/admin/organisateurs/page.tsx`** : même garde-fou que `/admin` (`isCurrentUserAdmin()`, 404 sinon). Liste tous les `profiles` (via `service_role`) croisés avec `supabase.auth.admin.listUsers({ perPage: 1000 })` pour récupérer email et dernière connexion (absents de `profiles`, uniquement dans `auth.users`) — une seule page de 1000 comptes maximum pour cette première version, pas de pagination : à revoir si le nombre d'organisateurs dépasse ce seuil un jour, pas un problème à l'échelle actuelle (bêta fermée).
- **`app/admin/organisateurs/actions.ts`** : `updateOrganizerPseudo` (édite `profiles.display_name`) et `setOrganizerDisabled` (bascule `profiles.disabled`) — même pattern que `restoreEvent` (`app/admin/actions.ts`) : re-vérification `is_admin` dans l'action elle-même, jamais confiée au seul gate de la page, écriture via `service_role`. `setOrganizerDisabled` refuse qu'un admin se désactive lui-même (vérifié par comparaison d'UUID), pour ne pas se retrouver bloqué à sa propre connexion suivante.
- **`components/admin/OrganisateurCard.tsx`** : une carte par organisateur (email, pseudo ou "Sans pseudo", date d'inscription, dernière connexion, badges "Admin"/"Désactivé"), édition du pseudo en ligne (même schéma que `EnTeteListe`), désactivation/réactivation avec confirmation en deux temps (même schéma que `SupprimerListeButton`, adapté puisque réversible ici).
- **Application du blocage** : vérifié dans `app/auth/callback/route.ts`, juste après `exchangeCodeForSession` — c'est le seul point de passage obligé pour obtenir une session (contrairement au Send Email Hook, qui n'intercepte que l'envoi du lien et ne bloquerait pas un lien déjà reçu avant la désactivation). Si `profiles.disabled = true`, déconnexion immédiate (`auth.signOut()`) et redirection vers `/connexion?erreur=compte_desactive`, message dédié dans `ConnexionForm.tsx`. **Limite connue, acceptable pour cette première version** : une session déjà active au moment de la désactivation n'est pas coupée en cours de route par ce mécanisme — seule la connexion suivante est bloquée.
- Pas de gestion de `profiles.is_admin` depuis cette interface (promotion/rétrogradation) — reste une opération manuelle en base, cohérent avec la décision déjà actée dans la section "Suppression d'une liste par l'organisateur" ci-dessus ("Aucun moyen de devenir admin depuis l'app").

**Testé** : `tsc`/`lint`/`build` propres. Rendu vérifié par capture d'écran avec des données bouchon (liste, édition de pseudo, confirmation de désactivation) — conforme. **Statut migration (20 août 2026)** : `0019_profiles_disabled.sql` appliquée sur les deux bases, `profiles.disabled` confirmée présente par requête REST directe sur la base de dev (`hvyinuoebkzghrbcbnqa`, historique de migration réparé via `supabase migration repair` après une première application manuelle par l'utilisateur via le SQL Editor) et sur la base de prod (`ppsaiaesnvwnkzjisvdr`). **Vérifié en conditions réelles par l'utilisateur le 7 septembre 2026** (voir "Refonte du dashboard super-administrateur" plus bas, qui couvre tout `/admin/*`) : le dashboard `/admin/organisateurs` fonctionne correctement. Seul le blocage de connexion dans le callback (`profiles.disabled = true` → déconnexion + redirection) n'a pas été spécifiquement confirmé au passage, pas de détail remonté à ce stade.

**Admin : prénom et nom à la place du pseudo (24 novembre 2026)** : `profiles.display_name` n'étant plus jamais demandé (remplacé par `first_name`/`last_name` le 25 août, voir "Recherche publique"), presque tous les organisateurs apparaissaient « Sans pseudo » dans l'admin. `/admin/organisateurs` affiche désormais « Prénom Nom » (repli « Prénom et nom non renseignés ») et le bouton « Modifier le nom » édite `first_name`/`last_name` (action `updateOrganizerName`, qui remplace `updateOrganizerPseudo`). `/admin/listes` et `/admin/cotisations` affichent aussi le prénom et le nom de l'organisateur (repli sur l'email), et le filtre de `/admin/listes` cherche en plus dans ce prénom/nom. Plus aucune lecture de `display_name` dans l'app.

## Refonte du dashboard super-administrateur (20 août 2026)

Demande explicite de l'utilisateur : le dashboard `/admin` existant (listes supprimées + bascule
maintenance) et `/admin/organisateurs` (CRUD organisateurs, voir "Dashboard super-administrateur —
CRUD organisateurs" ci-dessus) restent la base, mais l'ensemble doit devenir une vraie interface
avec navigation latérale, un écran de synthèse, et une nouvelle section cotisations. Toujours
réservé à `profiles.is_admin = true`, même garde-fou qu'aujourd'hui (404 si non-admin, re-vérifié
dans chaque action serveur — jamais confié au seul gate de la page).

### Navigation

Nouvelle mise en page partagée (`app/admin/layout.tsx`) avec une colonne de gauche fixe, 4
entrées :
- **Organisateurs** → `/admin/organisateurs` (existant, inchangé dans son contenu)
- **Listes** → `/admin/listes` (nouvelle page, remplace le contenu actuel de `/admin` qui ne
  montrait que les listes *supprimées* — voir "Section Listes" ci-dessous)
- **Cotisations** → `/admin/cotisations` (nouvelle page, voir "Section Cotisations" ci-dessous)
- **Bouton "Maintenance"** : pas un lien vers une page à part, un vrai bouton dans la colonne qui
  ouvre `MaintenanceToggle` (déjà développé, `components/admin/MaintenanceToggle.tsx`) en place
  (popover ou petite modale) — une pastille de couleur sur le bouton reflète l'état actuel
  (en ligne / en maintenance) sans avoir à l'ouvrir.

Le check `isCurrentUserAdmin()` (404 sinon) doit passer dans ce layout partagé plutôt que d'être
répété dans chaque `page.tsx` comme aujourd'hui — simplifie chaque page, sans rien changer à la
re-vérification systématique côté actions serveur (`app/admin/actions.ts`,
`app/admin/organisateurs/actions.ts`, et les nouveaux fichiers d'actions ci-dessous).

`/admin` (racine) devient l'écran de synthèse ci-dessous, plus une simple redirection vers les
listes supprimées.

### Écran de synthèse (nouvel `/admin`, avant de cliquer sur un item de la colonne)

Proposition de contenu (à ajuster librement à l'implémentation, l'utilisateur n'avait pas figé la
liste exacte) — des tuiles de stats groupées en 3 blocs, toutes calculables directement à partir
du schéma existant :

- **Organisateurs** : nombre total inscrits, nouveaux aujourd'hui, nouveaux sur les 7 derniers
  jours (`profiles.created_at` ou `auth.users.created_at`).
- **Listes** : nombre total, répartition ouvertes/brouillon, nouvelles sur les 7 derniers jours
  (`events.created_at`, `deleted_at is null`).
- **Réservations** : nombre total, sur les 7 derniers jours (`reservations.created_at`,
  `cancelled_at is null`).
- **Cotisations** : nombre de cotisations réussies (total et 7 derniers jours), montant total
  cotisé en euros (`sum(amount_cents) where status = 'succeeded'`, total et 7 derniers jours), et
  commission Kdovie cumulée (1 % théorique, via la même fonction pure que celle qui sert
  aujourd'hui au détail des frais affiché à l'invité dans `lib/fee-calculation.ts` — à vérifier
  précisément son nom exact à l'implémentation, pas relu dans le détail ici).
- **Comptes Stripe organisateurs** : répartition actif / en attente / aucun
  (`organizer_stripe_accounts.payouts_enabled`, cohérent avec `OrganizerStripeStatus` déjà utilisé
  ailleurs) — utile pour anticiper combien de bandeaux "Bandeau d'incitation à activer sa cagnotte
  Stripe" (voir section ci-dessous) sont actuellement affichés aux organisateurs.

### Section Listes (`/admin/listes`)

Remplace le contenu actuel de `/admin` (qui ne montrait que les listes supprimées) par une vue sur
**toutes** les listes, tous organisateurs confondus :

- **Filtre** en haut de la page, champ texte unique cherchant à la fois sur le nom de la liste et
  l'email de l'organisateur (même embedding `profiles(display_name)` déjà utilisé dans l'actuel
  `app/admin/page.tsx`, complété par un croisement avec `admin.auth.admin.listUsers()` pour
  l'email, même pattern que `app/admin/organisateurs/page.tsx`).
- **Lien pré-filtré depuis la page Organisateurs** : sur chaque `OrganisateurCard`
  (`components/admin/OrganisateurCard.tsx`), ajouter un bouton/lien vers
  `/admin/listes?q=<email de l'organisateur>` — arrive directement sur la vue Listes filtrée pour
  cet organisateur précis.
- **Désactiver** : bascule `events.status` entre `ouverte`/`brouillon` depuis l'admin — même
  mécanisme que le bouton "Fermer la liste"/"Ouvrir ma liste aux invités" déjà côté organisateur
  (`updateEventStatus`), juste actionnable aussi par un admin sur la liste de n'importe qui.
- **Supprimer, définitivement** : **décision explicite de l'utilisateur (20 août 2026, tranchée
  après clarification)** — contrairement à la suppression organisateur (`deleteEvent`, soft delete
  via `deleted_at`, gardée pour sa traçabilité comptable sur les cotisations Stripe), la
  suppression **depuis l'admin est un vrai `DELETE` en base**, irréversible, y compris pour les
  `gift_items`/`reservations`/`contributions` liés (cascade déjà en place sur les FK, voir
  migrations 0001/0002). Assumé en connaissance de cause : ça peut faire perdre la trace
  comptable d'une cotisation Stripe réellement encaissée sur cette liste. Vu la gravité,
  confirmation renforcée nécessaire — au minimum le nom de la liste à retaper pour confirmer (pas
  un simple "Oui" comme les autres confirmations en deux temps du produit), et un avertissement
  explicite si la liste a des cotisations `succeeded` liées (ex. "Cette liste a reçu 42,00 € de
  cotisations réelles — la suppression effacera aussi cette trace comptable.").
- **Prévisualiser le contenu, même si la liste n'est pas active** : depuis cette vue, un lien vers
  `/liste/[slug]` doit fonctionner pour l'admin même si `status = 'brouillon'` ou même si
  `deleted_at` est renseigné (aujourd'hui bloqué par `notFound()`/l'écran "pas encore ouverte" pour
  tout le monde, voir `app/liste/[slug]/page.tsx`). Nécessite d'ajouter un contrôle
  `estAdminViewer` (via `isCurrentUserAdmin()`) sur cette page, au même endroit que le
  `estProprietaire` déjà calculé pour `NavConnecte` — bypass du gating `estOuverte`/`deleted_at`
  uniquement pour un admin, en lecture seule comme un invité normal (pas d'injection de contrôles
  d'admin sur cette page publique). Prévoir un petit badge visuel discret ("Vue admin — liste non
  ouverte au public" ou équivalent) pour que ce ne soit jamais confondu avec ce qu'un vrai invité
  voit.

### Section Cotisations (`/admin/cotisations`)

Nouvelle page, liste toutes les `contributions` (`status = 'succeeded'` par défaut, envisager un
badge de statut si utile d'afficher aussi pending/failed — à l'appréciation de l'implémentation) :

- **Colonnes** : montant cotisé, qui a cotisé (`guest_name`/`guest_email`, "Anonyme" si vide comme
  partout ailleurs dans le produit), commission Kdovie réelle à 1 % (la part Kdovie pure, pas
  `application_fee_amount` tel qu'envoyé à Stripe aujourd'hui — celui-ci inclut aussi les frais
  Stripe reversés à la plateforme depuis le correctif du 19 août, voir "Bug frais Stripe absorbés
  par Kdovie" — recalculer la part 1 % seule avec la même fonction pure que le détail affiché à
  l'invité), liste/liste concernée, organisateur.
- **Filtre** en haut, même principe que la section Listes : un champ texte cherchant à la fois côté
  organisateur (nom/email) et côté invité cotisant (nom/email).
- Requête : `contributions` avec embedding vers `gift_items(title, events(name, organizer_id))`
  (même syntaxe d'embedding Supabase déjà utilisée dans `app/admin/page.tsx` pour
  `profiles(display_name)`), puis croisement avec `admin.auth.admin.listUsers()` pour l'email de
  chaque organisateur, même pattern que `app/admin/organisateurs/page.tsx`.

**Statut : implémenté et testé dans la mesure du possible (20 août 2026).**

- `app/admin/layout.tsx` porte désormais l'unique garde-fou `isCurrentUserAdmin()` (404 sinon) pour
  tout `/admin/*` ; retiré des `page.tsx` individuels (`organisateurs`, nouvel `listes`, nouveau
  `cotisations`, racine) — inchangé côté Server Actions, qui re-vérifient toutes indépendamment
  (`app/admin/actions.ts`, `app/admin/organisateurs/actions.ts`, nouveau
  `app/admin/listes/actions.ts`).
- `components/admin/AdminSidebar.tsx` : colonne de gauche fixe (empilée en haut sur mobile),
  3 liens (Organisateurs/Listes/Cotisations) + bouton "Maintenance" avec pastille d'état, qui ouvre
  `MaintenanceToggle` dans un popover plutôt qu'une page à part — `MaintenanceToggle` a reçu un
  prop `onChange` optionnel pour que la pastille de la colonne reste synchronisée sans dupliquer
  l'appel serveur. `setMaintenanceMode` revalide désormais `/admin` en mode `"layout"` (pas juste
  la page) pour que cette pastille reste juste sur toutes les sous-pages au prochain chargement.
- `/admin` (racine) : entièrement réécrite en écran de synthèse (tuiles de stats organisées en
  5 groupes — organisateurs, listes, réservations, cotisations, comptes Stripe — plutôt que 3, la
  liste exacte n'ayant pas été figée dans le cadrage). L'ancien contenu (listes supprimées
  uniquement) est remplacé, pas redirigé : il vit maintenant entièrement dans `/admin/listes`, qui
  montre toutes les listes (pas seulement les supprimées). `components/admin/RestaurerButton.tsx`
  devenu inutile a été supprimé (sa logique est réintégrée dans `ListeAdminCard`).
- `/admin/listes` (`app/admin/listes/page.tsx` + `actions.ts` + `components/admin/ListeAdminCard.tsx`)
  : filtre texte (nom de liste ou email organisateur) via `?q=`, lien pré-filtré ajouté sur chaque
  `OrganisateurCard` ("Voir ses listes"). Bascule ouverte/brouillon (`updateEventStatusAdmin`),
  restauration des listes supprimées (réutilise `restoreEvent`), et suppression **réelle et
  irréversible** (`deleteEventPermanently`, vrai `DELETE`, pas `deleted_at`) avec confirmation
  renforcée : le nom exact de la liste doit être retapé (vérifié aussi côté serveur, pas seulement
  désactivé côté UI), et un avertissement dédié s'affiche si la liste a des cotisations
  `succeeded` liées, avec le montant réel.
- `/admin/cotisations` (`app/admin/cotisations/page.tsx`) : tableau de toutes les cotisations
  réussies, filtre texte (organisateur ou invité) via `?q=`, commission Kdovie recalculée à la
  vraie part 1 % (`computeApplicationFeeAmountCents` sur le montant prélevé reconstitué via
  `computeMontantPreleveCents(amount_cents, fee_mode)` — pas `application_fee_amount` tel
  qu'envoyé à Stripe, qui inclut aussi les frais Stripe depuis le correctif du 19 août).
- `app/liste/[slug]/page.tsx` : nouveau contrôle `estAdminViewer` (via `isCurrentUserAdmin()`),
  au même endroit que `estProprietaire` — bypass du gating `estOuverte`/`deleted_at` uniquement
  pour un admin, avec un bandeau discret ("Vue admin — liste supprimée" / "non ouverte au public")
  au-dessus du contenu. Toujours en lecture seule, comme un invité normal.
- **Testé** : `tsc`/`lint`/`build` propres. Rendu vérifié par capture d'écran (page de
  prévisualisation temporaire avec des données bouchon, supprimée ensuite) sur desktop et mobile —
  a révélé un vrai bug de mise en page (la rangée de boutons d'action débordait du cadre de la
  carte sur mobile, `flex-none` empêchant le conteneur de rétrécir malgré son propre `flex-wrap`)
  sur `OrganisateurCard` **et** `ListeAdminCard` ; corrigé (`w-full sm:w-auto` à la place de
  `flex-none`) et revérifié par capture d'écran. Popover Maintenance et panneau de confirmation de
  suppression (avertissement + champ de retype) vérifiés visuellement aussi. **Pas testé en
  conditions réelles** : pas de session admin active dans cet environnement pour exercer
  `/admin/*` avec de vraies données (filtre, bascule de statut, suppression réelle, aperçu admin
  d'une liste brouillon/supprimée) — la logique repose sur les mêmes patterns déjà éprouvés
  ailleurs (CRUD organisateurs, `MaintenanceToggle`). **Vérifié en conditions réelles par
  l'utilisateur le 7 septembre 2026 : tout `/admin/*` fonctionne correctement** (pas de détail
  supplémentaire remonté par l'utilisateur à ce stade).

## Bandeau d'incitation à activer sa cagnotte Stripe sur /compte (20 août 2026)

Ajustement produit demandé par l'utilisateur, à traiter (pas un report backlog comme les sections précédentes) : un organisateur peut créer des articles en mode cotisation (`automatique` ou `cotisation_obligatoire`, voir "Règle de gestion : réservation vs cotisation par article") sans jamais être passé par la connexion de son compte Stripe (`/compte/profil`, bloc "Ma cagnotte"). Un invité qui tente de cotiser sur une liste ouverte dans ce cas tombe potentiellement dans un cas non prévu si aucun compte Stripe n'existe (`OrganizerStripeStatus` "aucun" — pas de `stripe_account_id` à fournir en `transfer_data.destination`, la création de la Checkout Session échouerait probablement). Le statut "en_attente" (compte créé, vérification en cours) reste géré correctement aujourd'hui côté invité (cotisation possible, reversement différé, voir tâche #18) — pas le même risque de rupture, mais l'organisateur a quand même intérêt à finaliser rapidement pour recevoir l'argent déjà cotisé.

Objectif : rendre ce manque visible à l'organisateur avant qu'un invité ne s'y heurte, directement sur son tableau de bord plutôt que de le découvrir a posteriori.

- **Déclencheur** : sur `/compte`, si l'organisateur a au moins un `gift_item` en mode `automatique` ou `cotisation_obligatoire` sur l'une de ses listes **ouvertes** (`events.status = 'ouverte'`, `deleted_at is null` — les brouillons ne sont pas concernés, aucun invité n'y a accès tant qu'elles ne sont pas ouvertes) **et** que son statut Stripe (`OrganizerStripeStatus`, `lib/organizer-stripe-status.ts`) n'est pas `"actif"`.
- **Contenu du bandeau**, wording différent selon le cas (ton chaleureux, sans jargon technique — cohérent avec la réécriture du bloc "Ma cagnotte" du 18 août) :
  - `"aucun"` : inviter à **créer** sa cagnotte — ex. "Certains de vos cadeaux acceptent les cotisations, mais vous n'avez pas encore connecté votre cagnotte pour recevoir l'argent."
  - `"en_attente"` : inviter à **finaliser** — ex. "Votre cagnotte est en cours de vérification : terminez sa configuration pour pouvoir recevoir l'argent de vos cotisations."
  - Bouton d'action vers `/compte/profil` dans les deux cas (pas de formulaire/onboarding inline sur le dashboard).
- **Bien visible** : en haut du dashboard, au-dessus de la liste des listes — pas un encart discret perdu au milieu d'autre chose.
- **Logique de statut à réutiliser, pas dupliquer une troisième fois** : le calcul (compte `organizer_stripe_accounts` existant ? `payouts_enabled` ?) existe déjà en deux endroits (`app/liste/[slug]/page.tsx` lignes ~52-62, et `/compte/profil`) — bonne occasion d'en extraire une fonction partagée (ex. dans `lib/organizer-stripe-status.ts`, qui ne contient aujourd'hui que le type) plutôt que de recopier la requête Supabase une troisième fois sur `/compte`.

**Statut : implémenté et testé dans la mesure du possible (20 août 2026).**

- `lib/organizer-stripe-status.ts` : nouvelle fonction pure `deriveOrganizerStripeStatus(account)`, réutilisée dans les 3 endroits (`/liste/[slug]`, `/compte/profil`, `/compte`) au lieu de la logique dupliquée. Au passage, `components/compte/StripeStatusCard.tsx` définissait son propre type `StripeStatus` avec une troisième valeur `"non_connecte"` au lieu de `"aucun"` — renommé pour n'avoir plus qu'un seul type partagé (`OrganizerStripeStatus`) dans toute l'app, la logique de rafraîchissement en direct depuis l'API Stripe propre à `/compte/profil` (pas de webhook dédié au compte Connect) reste inchangée par ailleurs.
- **Déclencheur affiné une seconde fois, sur retour d'usage (20 août 2026)** : pour le mode `auto` ("Cotisation et Réservation"), un article `status = 'disponible'` ne compte plus — tant qu'aucun invité n'a agi, il pourrait tout aussi bien être réservé directement, aucun risque avéré à ce stade. Ne compte désormais que si un invité a déjà choisi de cotiser (`status = 'cagnotte'`) ; `status = 'reserve'` reste exclu comme avant (option cotiser masquée pour les invités suivants une fois l'article verrouillé en réservation, voir "Règle de gestion : réservation vs cotisation par article"). Pour `cotisation_obligatoire` en revanche, le risque existe dès que l'article existe sur une liste ouverte, quel que soit son statut : c'est la seule action possible pour l'invité, pas d'alternative "réservation" pour absorber son intérêt en attendant. Logique vérifiée par script sur 6 cas (voir historique de session).
- Bandeau placé juste sous le titre "Bonjour {prénom}", avant le reste du tableau de bord — mêmes couleurs que la carte "Ajouter un cadeau en un lien" déjà sur cette page (`bg-[#F5E3C9]`), cohérent avec le ton chaleureux demandé.
- **Testé** : `tsc`/`lint`/`build` propres. Rendu des deux formulations (`"aucun"`/`"en_attente"`) vérifié par capture d'écran avec des données bouchon. **Pas testé en conditions réelles** : nécessiterait un compte organisateur avec un article en mode cotisation sur une liste ouverte et un statut Stripe non actif — pas de compte de test dans cet état actuellement (voir CRUD organisateurs, comptes de test précédents supprimés au fil de la session).
- **Retouche du 31 août 2026 (`commit aba78c6`)** : le bouton du bandeau ("Activez votre cagnotte") pointe désormais vers `/compte/profil#cagnotte` (ancre posée sur `StripeStatusCard`) au lieu du haut de la page — défilement natif du navigateur, aucun JS ajouté.

**Bandeau remplacé par une fenêtre (26 novembre 2026)** — décision utilisateur. Le bandeau rouge
« Activez votre cagnotte » est retiré de `/compte` au profit d'une fenêtre (`RappelPopup`,
`components/compte/RappelPopup.tsx`, composant commun avec la fenêtre « Vos proches ne peuvent pas
vous trouver » — `RappelRecherchePopup` supprimé). « Plus tard » mémorisé pour la session
(`sessionStorage`, clé `kdovie-rappel-cagnotte`). Bouton « Activer ma cagnotte » (statut `aucun`) ou
« Terminer la configuration » (`en_attente`) → `/compte/profil#cagnotte`. **Déclencheur élargi** :
dès qu'un cadeau d'une liste non supprimée, brouillon **compris**, est en « Cotisation uniquement »,
ou en « Cotisation et Réservation » pas encore réservé (`status != 'reserve'`) — remplace le
déclencheur affiné du 20 août (listes ouvertes seulement, `auto` seulement une fois en cagnotte).
Une seule fenêtre à la fois : la cagnotte passe avant la recherche publique. La pastille jaune
« Publier mes listes » reste.

**Bug « Cagnotte bientôt disponible » pour un visiteur connecté (28 novembre 2026)** :
`/liste/[slug]` lisait `organizer_stripe_accounts.payouts_enabled` avec les droits du visiteur. Un
visiteur **connecté** qui n'est pas l'organisateur ne voyait aucune ligne (policy `select_own` réservée
au propriétaire, policy publique réservée à `anon`) : statut « aucun », « Je cotise » masqué. Corrigé
en lisant cette colonne avec `createAdminClient()` côté serveur. Découvert au passage : la restriction
de colonne de la migration 0010 n'a jamais pris effet (grant de table par défaut à `anon` jamais
retiré), `stripe_account_id` de tous les organisateurs était lisible en anonyme. Migration
`0031_organizer_stripe_accounts_no_anon.sql` (retire la policy publique et tout accès `anon`).

## Onboarding Stripe Connect embarqué, sans quitter Kdovie (20 août 2026)

Demande explicite de l'utilisateur, motivée par une crainte réelle : aujourd'hui `startStripeOnboarding`
(`app/compte/profil/stripe-actions.ts`) crée un Account Link Stripe et fait un `redirect()` complet
vers une page hébergée par Stripe (hors de kdovie.com) pour tout le parcours de vérification
d'identité — l'organisateur quitte totalement l'app, ce qui est un vrai risque de décrochage pour un
public non technique (artisans, particuliers) qui ne connaît pas Stripe. Stripe propose exactement la
réponse à ce besoin : les **Connect embedded components**, en particulier le composant "Account
onboarding", qui affiche le même formulaire de vérification (mêmes champs, même logique de
validation, mêmes statuts) mais **intégré dans une page Kdovie** — l'organisateur ne quitte jamais
`kdovie.com`, l'URL ne change pas. Vu la documentation officielle (`docs.stripe.com/connect/embedded-onboarding`,
consultée le 20 août 2026) : c'est plus de travail d'intégration qu'une simple redirection, mais
Stripe le présente comme l'option recommandée précisément pour ce cas — rien d'exotique ni de
hors des sentiers battus.

**Ce qui ne change pas** : le compte connecté reste un compte `type: "express"` avec
`business_type: "individual"`, mêmes `business_profile`/`mcc` qu'aujourd'hui — l'onboarding embarqué
est compatible avec les comptes Express (la doc Stripe distingue explicitement les scénarios "Full
Dashboard" / "Express Dashboard" / "No Dashboard", Express est un cas de figure supporté nativement).
Aucune migration de schéma nécessaire, `organizer_stripe_accounts` reste identique.

### Ce qui change

- **Nouvelles dépendances client** : `@stripe/connect-js` et `@stripe/react-connect-js` (packages
  différents de `@stripe/stripe-js`/`@stripe/react-stripe-js`, retirés du projet le 18 août pour la
  cotisation invité — pas de lien entre les deux, ne pas les réintroduire par erreur en pensant que
  c'est la même famille).
- **Extraire la création de compte dans un helper partagé** : le bloc de `startStripeOnboarding` qui
  crée le compte Stripe Connect s'il n'existe pas encore (lignes ~47-111 aujourd'hui — vérification du
  compte existant, création avec `business_type`/`business_profile`/`mcc`, upsert dans
  `organizer_stripe_accounts`) doit devenir une fonction partagée (ex.
  `lib/stripe-connect-account.ts`, `ensureOrganizerStripeAccount(userId, businessUrl)` qui retourne
  le `stripe_account_id`), réutilisée à la fois par l'ancien mécanisme (s'il est gardé, voir plus bas)
  et par le nouvel endpoint de session ci-dessous — éviter une troisième copie de cette logique de
  création de compte.
- **Nouvelle route serveur pour émettre une Account Session** (ex.
  `app/api/stripe/account-session/route.ts`, `POST`, réservé à l'utilisateur connecté — même
  vérification `auth.getUser()` que le reste de `/compte`) : appelle `ensureOrganizerStripeAccount`
  puis `stripe.accountSessions.create({ account: stripeAccountId, components: { account_onboarding:
  { enabled: true } } })`, renvoie `{ client_secret }`. Ces sessions sont éphémères et à usage
  limité — c'est le composant embarqué lui-même qui rappelle cet endpoint automatiquement quand il a
  besoin d'un nouveau secret (callback `fetchClientSecret`), pas à gérer manuellement côté Kdovie.
- **Nouveau composant client** (ex. `components/compte/StripeEmbeddedOnboarding.tsx`), affiché à la
  place de la redirection actuelle dans `StripeStatusCard.tsx` pour les statuts `"aucun"` et
  `"en_attente"` : `loadConnectAndInitialize` (avec `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, déjà
  présente en variable d'environnement, et `fetchClientSecret` pointant vers la nouvelle route) +
  `<ConnectComponentsProvider>` + `<ConnectAccountOnboarding>` (composants de `@stripe/react-connect-js`).
  Le bouton actuel ("Activer les cagnottes" / "Continuer la vérification") ouvre ce composant
  directement dans la carte "Ma cagnotte", plutôt que de soumettre un formulaire vers une Server
  Action qui redirige.
- **Rafraîchir le statut sans rechargement de page** : aujourd'hui, `/compte/profil` (lignes ~38-64)
  relit le statut Stripe à chaque chargement de page, ce qui fonctionnait naturellement puisque
  l'organisateur revenait sur cette page après la redirection Stripe. Avec l'embarqué, il ne quitte
  jamais la page — il faut déclencher ce rafraîchissement manuellement via le callback `onExit` du
  composant `ConnectAccountOnboarding` (déclenché à la sortie du flux, complété ou non), par exemple
  avec `router.refresh()` (Next.js) pour relancer le server component et sa logique existante de
  poll `stripe.accounts.retrieve()`/mise à jour de `payouts_enabled` — cette logique de poll elle-même
  ne change pas, seul le déclencheur change.
- **Thème visuel** : `loadConnectAndInitialize` accepte une option `appearance` pour aligner les
  couleurs du formulaire sur la charte Kdovie (corail `#E8734A`, jaune `#F5B942`, crème `#FFF8F0`) —
  à explorer à l'implémentation, paramètres exacts non vérifiés ici, se référer à la doc Stripe du
  moment plutôt qu'à ce texte.

### Hors périmètre pour cette tâche

- **Statut `"actif"`** : le bouton "Gérer mon compte Stripe" (lien vers le Dashboard Express externe)
  reste inchangé pour l'instant *(repris le 6 septembre 2026 — voir "### Statut 'actif' : bouton
  'Voir mon solde et mes versements'" à la fin de cette section)*. Stripe propose aussi un composant
  "Account management" embarqué pour ce cas — pas construit (jugé trop lourd, voir même mise à jour).
- **Pas de fallback vers l'ancienne redirection** : l'ancien mécanisme (Account Link + redirect) peut
  être entièrement retiré plutôt que gardé en secours — la doc Stripe indique au contraire que
  l'onboarding hébergé classique ne fonctionne pas dans certains contextes (webview mobile/desktop)
  où l'embarqué, lui, fonctionne, donc pas de régression de compatibilité à craindre en le retirant.

**Statut : implémenté et testé dans la mesure du possible (20 août 2026).**

- `lib/stripe-connect-account.ts` : `ensureOrganizerStripeAccount(userId, userEmail, businessUrl)`,
  logique de création de compte extraite de `startStripeOnboarding` (même `business_type:
  "individual"`, `mcc: "7299"`, `business_profile` qu'avant — rien de changé sur ce plan). Réutilisée
  à la fois par `startStripeOnboarding` (conservé, mais uniquement pour le statut `"actif"` → bouton
  "Gérer mon compte Stripe", inchangé comme prévu dans le hors périmètre ci-dessus) et par la nouvelle
  route `app/api/stripe/account-session/route.ts` (`POST`, réservée à l'utilisateur connecté) qui émet
  l'Account Session (`stripe.accountSessions.create` avec `components.account_onboarding.enabled:
  true`).
- `components/compte/StripeEmbeddedOnboarding.tsx` : `loadConnectAndInitialize` (`@stripe/connect-js`)
  + `ConnectComponentsProvider`/`ConnectAccountOnboarding` (`@stripe/react-connect-js`), thème
  `appearance.variables` aligné sur la charte (`colorPrimary`/`buttonPrimaryColorBackground` corail,
  `colorText` `#4A3529`) — noms de variables vérifiés sur la doc Stripe du jour
  (`docs.stripe.com/connect/embedded-appearance-options`), pas devinés. `fetchClientSecret` appelle la
  nouvelle route à chaque fois qu'un secret est nécessaire, comme documenté.
- `components/compte/StripeStatusCard.tsx` : pour `"aucun"`/`"en_attente"`, le bouton n'est plus dans
  un `<form action={startStripeOnboarding}>` — un simple `onClick` bascule un état local qui affiche
  `StripeEmbeddedOnboarding` directement dans la carte, à la place du bouton. `onExit` referme le
  panneau et appelle `router.refresh()` pour relancer la logique de poll `payouts_enabled` déjà en
  place dans `app/compte/profil/page.tsx` (page.tsx lui-même inchangé, seul le déclencheur change,
  comme prévu). Le statut `"actif"` garde son ancien `<form>`/Server Action, strictement inchangé.
- Dépendances ajoutées : `@stripe/connect-js`, `@stripe/react-connect-js` — bien distinctes de
  `@stripe/stripe-js`/`@stripe/react-stripe-js` (retirées le 18 août pour la cotisation invité, pas de
  lien entre les deux familles).
- **Testé** : `tsc`/`lint`/`build` propres. Vérifié réellement (pas mocké) via une page de
  prévisualisation temporaire (supprimée ensuite) : les 3 états de `StripeStatusCard` rendus
  correctement par capture d'écran ; clic sur "Activer les cagnottes" confirmé — le bouton disparaît
  au profit du panneau embarqué, qui appelle pour de vrai `/api/stripe/account-session` (confirmé
  401 sans session, comme attendu) puis affiche sa propre UI d'erreur Stripe native ("Something went
  wrong — There was an error during authentication") plutôt que de planter, exactement le
  comportement documenté pour un composant sans session valide. Chaîne complète exercée de bout en
  bout (bouton → route → `ensureOrganizerStripeAccount` non atteint car 401 avant → composant Stripe)
  à l'exception du dernier maillon (un vrai organisateur connecté qui termine réellement la
  vérification), qui nécessiterait une session authentifiée réelle non disponible dans cet
  environnement.

### Incident : "Une erreur est survenue lors de l'authentification" à l'activation de la cagnotte (6 septembre 2026)

L'utilisateur a tenté d'activer sa cagnotte et a eu l'erreur native du composant Stripe embarqué
("Un problème est survenu. Une erreur est survenue lors de l'authentification."). Ce message
apparaît dès que `fetchClientSecret` échoue ou renvoie autre chose qu'un `client_secret` valide.

**Cause trouvée** — l'erreur Stripe réelle n'était **jamais loggée** (`catch {}` muet dans
`app/api/stripe/account-session/route.ts`), donc invisible. Après ajout d'un `console.error`, la
vraie erreur est apparue :

```
business_profile[url] : "Not a valid URL" (url_invalid)
```

`ensureOrganizerStripeAccount` (et `startStripeOnboarding`) construisaient `business_profile.url`
à partir de l'en-tête `host` de la requête — en local ça donne `http://localhost:3000`, que Stripe
refuse (`url_invalid`), ce qui faisait échouer `stripe.accounts.create` → 500 → le composant
affiche son erreur d'authentification générique. Reproduit puis corrigé.

**Correctif** :
- `app/api/stripe/account-session/route.ts` **et** `app/compte/profil/stripe-actions.ts` : le
  `businessUrl` passé à Stripe vient désormais de `SITE_URL` (`lib/site-url.ts`, `https://kdovie.com`
  ou `NEXT_PUBLIC_SITE_URL`), jamais de l'en-tête `host` — toujours une URL publique valide, quel que
  soit l'environnement. Le `returnUrl` de `startStripeOnboarding` (Account Link) reste basé sur
  `host`, lui (on veut revenir sur l'environnement d'origine).
- Le `console.error("[account-session] échec:", error)` est **gardé** — indispensable pour
  diagnostiquer la prochaine fois (visible dans les logs de fonction Vercel).
- **Testé** : `/api/stripe/account-session` appelé avec une vraie session (compte de test Supabase
  créé puis supprimé) + clés Stripe **test** → renvoie bien un `client_secret` `accs_secret_…`
  valide (échouait avant sur `url_invalid`). Compte Stripe Connect de test créé au passage bien
  supprimé (`stripe.accounts.del`).
- **Si l'utilisateur teste sur une URL déployée** (`kdovie.com`, alias preview) et pas en local :
  `businessUrl` valait déjà `https://…`, donc l'erreur venait d'ailleurs — dans ce cas le
  `console.error` sur Vercel montre la vraie cause.

**Cause réelle de l'incident sur `kdovie.com`, identifiée via le log Vercel (6 septembre 2026) —
100 % côté Stripe, aucun code en cause** :

```
You must complete your platform profile to use Connect and create live connected accounts.
Visit your dashboard at https://dashboard.stripe.com/connect/accounts/overview to answer the questionnaire.
```

Le compte Stripe **live** de Prowebia (`acct_1U5fymBbsisT0OhX`, la plateforme) n'avait pas rempli le
**questionnaire de profil de plateforme Connect** en mode live. Stripe l'exige avant d'autoriser la
création du moindre compte connecté en live — `stripe.accounts.create` renvoie un 400 tant que ce
n'est pas fait. En mode test ce questionnaire n'est pas demandé (d'où le succès du test avec
`sk_test`). **Action utilisateur uniquement** : dashboard Stripe en mode Live →
`https://dashboard.stripe.com/connect/accounts/overview` → répondre au questionnaire (rôle dans les
transactions, responsabilité litiges/remboursements, PCI…). Le code n'a pas de correctif à recevoir
pour ça. **Confirmé résolu le 7 septembre 2026** : l'utilisateur a réussi à créer un compte Stripe
Connect en mode live sans erreur — puisque `stripe.accounts.create` bloque précisément tant que ce
questionnaire n'est pas répondu (voir l'erreur ci-dessus), une création réussie prouve que le
questionnaire est bien complété. Plus un point ouvert.

### Statut "actif" : bouton "Voir mon solde et mes versements" (6 septembre 2026)

Le "hors périmètre" ci-dessus est repris, mais **sans embarqué** — décision tranchée après avoir
essayé puis écarté deux alternatives :

- ~~ouverture du Dashboard Express dans un **nouvel onglet**~~ : bloqueur de pop-up, et l'organisateur
  peut fermer l'onglet et se retrouver sur Stripe sans retour évident vers Kdovie.
- ~~composants **embarqués** (`ConnectPayouts` + `ConnectAccountManagement`) dans la carte~~ : jugé
  trop lourd par l'utilisateur ("ça complexifie Kdovie"). Retiré.

**Retenu : redirection dans le même onglet**, comme avant. `app/compte/profil/stripe-actions.ts`
→ `openStripeExpressDashboard` : `stripe.accounts.createLoginLink(stripeAccountId)` puis
`redirect(loginLink.url)` — le lien de connexion à usage unique ouvre le Dashboard Express (solde,
historique des versements, coordonnées bancaires). L'ancien `startStripeOnboarding` (Account Link
`type: "account_onboarding"`, qui renvoyait toujours vers le formulaire de config au lieu du solde)
est remplacé par celui-ci. `StripeStatusCard` "actif" : `<form action={openStripeExpressDashboard}>`
+ bouton "Voir mon solde et mes versements".

Le composant `ConnectAccountManagement` embarqué reste une piste possible plus tard si l'utilisateur
change d'avis — pas construit, ne pas le reproposer sans nouveau feu vert explicite.

## Prix Amazon réactivé (20 août 2026)

Décision du 17 août ("pas de repli prix pour Amazon") inversée sur demande de l'utilisateur, après
recherche sur les sélecteurs de scraping Amazon actuellement utilisés en pratique (20 août 2026) :
le prix faux observé à l'époque ne
venait pas d'une impossibilité générale de cibler le bon prix sur Amazon, mais d'un sélecteur non
scopé (`.a-price .a-offscreen` seul) qui matche aussi bien le prix du produit principal que ceux des
produits sponsorisés/"fréquemment achetés ensemble" ailleurs sur la même page — d'où des prix
occasionnellement erronés. En scopant la recherche au conteneur du prix principal ("buybox"), le
problème se résout sans rien perdre en fiabilité.

**Implémenté dans `lib/scrape-article.ts`**, dans le même bloc "Repli Amazon" que titre/image,
liste de sélecteurs essayés dans l'ordre (le premier qui matche un prix parsable gagne) :

1. `#corePriceDisplay_desktop_feature_div .a-price .a-offscreen`
2. `#corePrice_feature_div .a-price .a-offscreen`
3. `.priceToPay .a-offscreen`
4. `.apexPriceToPay .a-offscreen`
5. `#priceblock_ourprice`
6. `#priceblock_dealprice`

Comme pour titre/image, si aucun de ces sélecteurs ne matche (page Amazon avec une structure
différente, produit sans buybox classique...), le principe reste inchangé : champ laissé vide,
jamais de prix inventé — l'organisateur le saisit à la main dans ce cas. Amazon fait évoluer sa
structure de page régulièrement ; si des prix faux ou manquants réapparaissent sur des cas précis,
revoir/étendre cette liste de sélecteurs plutôt que de redésactiver le repli en bloc.

**Testé** : `tsc`/`lint` propres. Pas encore vérifié contre une vraie page produit Amazon en
conditions réelles (à faire au prochain ajout d'article Amazon depuis l'app).

## Intégration Bright Data pour la fiche produit Amazon (20 août 2026)

Corrige et remplace un premier brief rédigé sans avoir ce `CLAUDE.md` sous les yeux (celui-là
supposait à tort un backend PHP/MySQL sur Hostinger — sans rapport avec le vrai stack). Complète le
pipeline de scraping déjà en place (`app/compte/evenements/[slug]/scrape-action.ts` +
`lib/scrape-article.ts`, voir "Scraping des métadonnées d'article" et "Service de scraping tiers —
ScrapingAnt" plus haut) sans le réexpliquer.

**Problème résolu** : sur Amazon, ScrapingAnt tombe régulièrement sur la page de vérification
"cliquez pour continuer vos achats" et échoue même sur le titre/l'image, pas seulement le prix
(pourtant réactivé le jour même, voir "Prix Amazon réactivé" ci-dessus, avec des sélecteurs scopés
qui fonctionnent quand la page arrive jusqu'à cheerio — le souci ici est en amont, ScrapingAnt ne
récupère parfois aucune page utilisable). Amazon étant le site le plus utilisé sur Kdovie, ce trou
pèse lourd sur l'ajout d'article.

**Décision** : Bright Data (Amazon Scraper API, dataset structuré dédié) route toutes les URLs
`amazon.fr` à la place de ScrapingAnt + cheerio, **avec ScrapingAnt + le repli Amazon existant
gardés comme filet de secours** si Bright Data échoue ou n'est pas configuré — décision du
20 août 2026, après discussion : le brief initial proposait de retirer purement et simplement le
repli cheerio Amazon une fois Bright Data validé, mais ça aurait signifié plus aucun filet pour
Amazon en cas de panne/quota dépassé côté Bright Data (un service tiers de plus, pas de garantie
de disponibilité), alors que le pipeline ScrapingAnt vient justement d'être remis en état de marche
pour le prix le jour même. Le pipeline ScrapingAnt + cheerio reste **strictement inchangé** pour
tous les autres marchands.

**Pourquoi ce périmètre reste limité à Amazon** (question étudiée en amont, ne pas rouvrir) :
Bright Data n'a de dataset structuré dédié que pour un catalogue fermé de sites, où les gros
retailers français (Fnac, Darty, Cdiscount, Conforama, But) ne figurent pas. Pour un site sans
dataset dédié, l'équivalent générique Bright Data ("Web Unlocker") ne renvoie que du HTML brut à
parser soi-même — aucun gain par rapport à ScrapingAnt, en plus d'être payant à l'usage (~3$/1000
requêtes, pas de palier gratuit récurrent) contre le palier gratuit de 10 000 crédits/mois déjà en
place et validé en prod pour ScrapingAnt. Si un autre marchand pose un jour le même genre de
problème documenté (échecs répétés même via ScrapingAnt), réévaluer au cas par cas si Bright Data a
un dataset dédié pour lui — jamais basculer tout le pipeline par défaut.

### Ce qui ne change pas

- Scraping toujours strictement côté serveur (Server Action), jamais côté navigateur.
- Le formulaire d'ajout reste utilisable manuellement si tout échoue ou dépasse le timeout — jamais
  de blocage, jamais de valeur inventée (champ vide plutôt qu'un prix approximatif).
- Pas de cache : un article n'est scrapé qu'une fois, à l'ajout — `gift_items.title/price_cents/image_url`
  stockent ensuite la valeur définitive, modifiable à la main via "Modifier" (déjà en place). Aucune
  table de cache à créer.
- Les liens d'affiliation (`lib/affiliate-link.ts`, tâche #19) sont un sujet totalement indépendant,
  déjà résolu par simple ajout de `tag=<AMAZON_ASSOCIATE_TAG>` à l'URL — sans rapport avec cette
  tâche, ne pas y toucher, pas de PA-API (le projet n'en a pas besoin).

### Où intervenir — corrections apportées au brief initial après relecture du code réel

- **`hostnameFromUrl`** vit dans `lib/url.ts` (pas dans `lib/affiliate-link.ts` comme écrit dans le
  brief initial — ce fichier l'importe seulement). Réutiliser tel quel depuis `lib/url.ts`, ne pas en
  écrire un second.
- **`app/compte/evenements/[slug]/scrape-action.ts`, dans `scrapeArticleUrl`** : le point
  d'aiguillage n'est pas "en tête du fichier" mais **après** le bloc existant qui parse l'URL et
  nettoie ses paramètres (`parsedUrl.search = ""`, `parsedUrl.hash = ""`, déjà en place lignes
  ~130-148) — réutiliser ce même `parsedUrl` déjà nettoyé pour l'appel Bright Data plutôt que de
  reparser l'URL une seconde fois. Si `hostnameFromUrl(parsedUrl.toString()) === "amazon.fr"` :
  tenter `fetchAmazonProductViaBrightData(parsedUrl.toString())` ; en cas de résultat vide/échec
  (clé absente, timeout, erreur HTTP, produit introuvable), **retomber sur le chemin existant**
  (`fetchViaScrapingAnt` puis `fetchDirect` puis `parseArticleMetadata`) exactement comme
  aujourd'hui, au lieu de renvoyer `EMPTY_RESULT` directement. Pour tout autre domaine, comportement
  strictement inchangé.
- **Titre : ne pas passer par `truncateTitle`** (`lib/gift-item.ts`) comme suggéré dans le brief
  initial — cette fonction est un filet de sécurité pour l'affichage dans les emails (titres saisis
  à la main, non raccourcis au scraping), pas le mécanisme de raccourcissement lui-même. Le vrai
  mécanisme est `shortenTitle` (`lib/scrape-article.ts`), qui produit `{ title, originalTitle }` et
  alimente le bouton "voir plus"/titre complet dépliable déjà en place sur les cartes. `scrapeArticleUrl`
  applique déjà `shortenTitle` une seule fois, de façon uniforme, juste après avoir obtenu un
  résultat (lignes ~160-164) — la fonction Bright Data doit donc renvoyer le **titre brut, non
  raccourci** (comme le fait déjà `parseArticleMetadata` pour les autres sources), pour continuer à
  passer par ce même `shortenTitle` unique en aval plutôt que d'appliquer une troncature différente
  et perdre le "voir plus" sur les articles Amazon via Bright Data.
- **Nouveau fichier `lib/scrape-amazon-brightdata.ts`** : `fetchAmazonProductViaBrightData(url: string): Promise<ScrapedArticle | null>`
  (type `ScrapedArticle` déjà défini dans `lib/scrape-article.ts` — `{ title, originalTitle, priceCents, imageUrl }`,
  réutiliser tel quel, `originalTitle` toujours `null` en sortie de cette fonction pour la raison
  ci-dessus). Retourne `null` (pas un objet à champs vides) sur tout échec, pour que l'appelant sache
  distinguer "reponse Bright Data vide" de "Bright Data a échoué, il faut retomber sur ScrapingAnt".
- **Ne pas retirer** le repli Amazon spécifique de `lib/scrape-article.ts` (sélecteurs
  `#productTitle`, `#landingImage`/`#imgTagWrapperId`, et les sélecteurs de prix scopés ajoutés le
  20 août — voir "Prix Amazon réactivé" ci-dessus) — contrairement à ce que demandait le brief
  initial, ce repli reste le filet de secours pour Amazon quand Bright Data est indisponible, voir
  décision ci-dessus.

### Spécification technique Bright Data (Datasets API)

À valider par un premier appel réel avant de figer le mapping des champs, en particulier le nom
exact du champ image (non confirmé dans la doc publique consultée en amont) :

- Authentification : `Bearer <clé API>` (générée dans les paramètres du compte Bright Data).
- Endpoint : `POST https://api.brightdata.com/datasets/v3/scrape?dataset_id=gd_l7q7dkf244hwjntr0&format=json`
- Corps : tableau JSON `[{"url": "..."}]` — un seul élément ici (l'API accepte jusqu'à 20 URLs par
  appel synchrone, non utile pour un ajout d'article à la fois).
- Délai : 10 à 30s en général, timeout Bright Data à 1 minute (au-delà, HTTP 202 avec un
  `snapshot_id` à interroger en asynchrone — ne devrait pas arriver pour une seule URL produit).
  Prévoir un timeout côté `fetch` d'environ 35-40s ; tout dépassement traité comme un échec propre
  (retombe sur ScrapingAnt, voir ci-dessus), jamais un crash.
- Réponse attendue (à confirmer au premier test réel) : tableau JSON, un objet par URL demandée,
  a priori `title`, `price`, `currency`, `image` (ou `images`), `availability`, `asin`, `brand`.

```bash
curl -X POST \
  "https://api.brightdata.com/datasets/v3/scrape?dataset_id=gd_l7q7dkf244hwjntr0&format=json" \
  -H "Authorization: Bearer VOTRE_CLE_API" \
  -H "Content-Type: application/json" \
  -d '[{"url": "https://www.amazon.fr/dp/XXXXXXXXXX"}]'
```

### Points d'attention

- **Prix en centimes** : convertir le `price` (probablement un float en euros) avec
  `Math.round(price * 100)`, jamais une multiplication non arrondie (erreur de flottant). Vérifier
  que `currency` vaut bien `EUR` pour une URL `amazon.fr` — sinon laisser `priceCents` à `null`
  plutôt que stocker un prix dans la mauvaise devise.
- **Zone grise CGU Amazon** : Bright Data scrape Amazon sans licence officielle. Service tiers
  établi qui gère proprement l'anti-bot, mais hors du cadre strict des CGU Amazon — assumé
  consciemment par l'utilisateur, pas un point bloquant technique.
- **Palier gratuit** : de l'ordre de plusieurs milliers de requêtes/mois annoncé par Bright Data,
  non vérifié en conditions réelles. Pas de suivi de quota custom à construire côté app — le
  dashboard Bright Data suffit, même principe que pour ScrapingAnt aujourd'hui.
- **Compte à créer par l'utilisateur** sur Bright Data (Claude ne peut pas créer de compte à sa
  place), clé posée en variable d'environnement Vercel, ex. `BRIGHTDATA_API_KEY` — même schéma que
  `SCRAPINGANT_API_KEY`/`AMAZON_ASSOCIATE_TAG`/`RESEND_API_KEY`. Tant qu'elle n'est pas définie :
  repli automatique sur ScrapingAnt (voir ci-dessus), pas d'erreur.

### Definition of done

- Pour une URL `amazon.fr` valide, `scrapeArticleUrl` tente Bright Data en premier, avec repli
  automatique et silencieux sur ScrapingAnt + cheerio en cas d'échec (clé absente, timeout, erreur,
  produit introuvable) — jamais de formulaire totalement vide si le repli peut aboutir.
- Titre (raccourci via `shortenTitle` en aval, comme toutes les sources), prix (centimes, arrondi
  correct, devise vérifiée) et image correctement remontés et enregistrés sur `gift_items` pour au
  moins 5 à 10 URLs `amazon.fr` réelles et variées, y compris si possible l'ASIN qui posait problème
  avec ScrapingAnt pendant les tests précédents.
- Échec Bright Data → repli ScrapingAnt → si ça échoue aussi, formulaire vide utilisable
  manuellement, jamais de crash.
- `npx tsc --noEmit`, `npm run lint`, `npm run build` propres.
- Compte-rendu de ce qui a été réellement observé dans la réponse Bright Data (noms de champs
  exacts, notamment image et devise) — pas garanti à 100 % par la doc publique consultée en amont.

### Hors scope

- Autres TLD Amazon que `.fr` — pas nécessaire, les liens d'affiliation (tâche #19) sont eux-mêmes
  limités à `.fr` pour l'instant.
- Fnac/Darty via Awin — sujet séparé, déjà noté comme reporté (tâche #19).
- Tout ce qui touche `lib/affiliate-link.ts` — déjà fonctionnel, sans rapport avec cette tâche.

**Statut : implémenté et validé par des appels réels (24 août 2026).**

- `lib/scrape-amazon-brightdata.ts` : `fetchAmazonProductViaBrightData(url)`, appelle
  `POST https://api.brightdata.com/datasets/v3/scrape?dataset_id=gd_l7q7dkf244hwjntr0&format=json`
  avec `Authorization: Bearer BRIGHTDATA_API_KEY`. Retourne `null` (jamais d'exception) si la clé est
  absente, sur toute erreur HTTP, timeout (40s), réponse de forme inattendue, bascule asynchrone
  (`snapshot_id`) ou produit sans aucune donnée exploitable — dans tous ces cas l'appelant retombe
  sur ScrapingAnt + cheerio, filet de secours intégralement conservé.
- **Mapping des champs corrigé après un premier test réel qui a contredit la doc publique** :
  - **Pas de champ `price`** : la doc annonçait ce nom, la vraie réponse ne le contient jamais.
    Deux champs coexistent, `initial_price` (prix barré/plein tarif) et `final_price` (prix
    actuellement affiché, déjà remisé le cas échéant — identique à `initial_price` en l'absence de
    remise). `final_price` est le bon champ à utiliser en priorité (code : essaie `final_price`
    puis, à défaut, `initial_price`). Les deux sont **absents** (pas juste `null`) quand l'article
    est indisponible — pas de prix à afficher dans ce cas, déjà géré correctement (`parsePriceCents`
    renvoie `null` sur une valeur non finite).
  - **Pas de champ `main_image`** : la doc annonçait ce nom, absent de toute réponse réelle
    observée. Les vrais champs sont `image_url`/`image` (identiques dans les 5 cas testés) et
    `images` (tableau) — code essaie `image_url`, puis `image`, puis le premier élément de `images`.
  - `title` et `currency` (`"EUR"` confirmé sur amazon.fr) conformes à la doc, aucun changement.
- **`app/compte/evenements/[slug]/scrape-action.ts`** : `scrapeArticleUrl` tente
  `fetchAmazonProductViaBrightData` en premier uniquement si `hostnameFromUrl(...) === "amazon.fr"`
  (réutilise `parsedUrl` déjà nettoyé de ses paramètres, pas de re-parsing), juste après le nettoyage
  existant de l'URL. `shortenTitle` reste appliqué une seule fois en aval, sur le résultat quelle que
  soit la source (Bright Data ou ScrapingAnt/cheerio) — Bright Data renvoie bien le titre brut,
  `originalTitle` toujours `null` en sortie de la fonction comme demandé. Comportement strictement
  inchangé pour tout domaine autre qu'amazon.fr.
- **Testé réellement, avec la vraie clé Bright Data posée par l'utilisateur le 24 août 2026**, sur
  5 URLs `amazon.fr` réelles et variées (2 enceintes Echo Dot remisées en bundle, 1 enceinte Echo Dot
  indisponible, 1 aspirateur robot indisponible, 1 livre sans remise) :
  - `fetchAmazonProductViaBrightData` appelé directement pour chacune : titre, image et prix (en
    centimes, ex. 55,98 € → `5598`) corrects sur les 3 produits en stock ; sur les 2 produits
    indisponibles, `priceCents: null` tout en conservant titre et image — comportement attendu, pas
    un échec.
  - Chaîne complète `scrapeArticleUrl` testée sur une URL avec paramètres de tracking
    (`?ref=...&utm_source=...`) : nettoyage d'URL, détection amazon.fr, appel Bright Data,
    `shortenTitle` appliqué en aval — titre correctement raccourci au séparateur `" | "` avec
    `originalTitle` préservé, exactement le comportement attendu pour le bouton "voir plus".
  - `tsc`/`lint`/`build` propres après correction du mapping.
  - **Anecdote de diagnostic gardée pour référence** : les tout premiers appels (avant de trouver de
    vraies URLs produit) sont tombés sur une réponse `[{"timestamp", "input"}]` sans aucune donnée —
    confirmé via l'endpoint `/datasets/v3/progress/{snapshot_id}` (`records: 0, errors: 1`) qu'il
    s'agissait d'un vrai échec de scraping Bright Data sur ces URLs précises (ASIN choisis au hasard,
    probablement invalides), pas d'un problème de format de requête — résolu en testant avec des
    URLs `amazon.fr` réellement en ligne (trouvées via recherche web plutôt que devinées).
  - **Non testé** : le dépôt effectif sur `gift_items` via le vrai formulaire "Ajouter un cadeau"
    (`AjouterArticleForm`/`createGiftItem`) — nécessiterait une session organisateur connectée,
    indisponible dans cet environnement. La fonction de scraping elle-même est validée de bout en
    bout ; son branchement au formulaire n'a pas changé (toujours `scrapeArticleUrl`, même
    signature), risque de régression jugé faible.

### Retour d'usage : lenteur perçue sur Amazon (24 août 2026)

Une fois la clé posée, constat de l'utilisateur en usage réel : "ça marche mais c'est super long".
Diagnostiqué par mesure directe (pas une supposition) : un appel Bright Data prend 6 à 12 secondes
sur les produits testés, cohérent avec les "10 à 30s en général" annoncés par leur doc — Bright Data
scrape la page en profondeur (avis clients, analyse de sentiment, badges...) même si Kdovie n'utilise
que titre/prix/image. Rien côté code Kdovie n'ajoute de délai supplémentaire (`AjouterArticleForm`
n'appelle `scrapeArticleUrl` qu'une fois, pas de double appel).

Rapproché d'un précédent déjà tranché dans ce projet : le mode `browser=true` de ScrapingAnt avait
été testé puis retiré en août pour une lenteur comparable (9-25s, jugées "beaucoup trop lentes").
Question reposée à l'utilisateur plutôt que tranchée seul, vu ce précédent — trois options
proposées (garder tel quel / réduire le timeout pour basculer plus vite sur ScrapingAnt / retirer
Bright Data). **Décision : garder Bright Data tel quel** (contrairement au cas ScrapingAnt
`browser=true`, la fiabilité gagnée sur Amazon — site le plus utilisé sur Kdovie, historiquement le
plus sujet à échec — vaut mieux que la rapidité perdue), complétée d'une amélioration UX : overlay
plein écran (fond assombri, spinner centré, message d'attente rassurant) pendant la récupération,
plutôt que le seul petit spinner du bouton, pour que l'attente soit explicitement annoncée plutôt que
simplement subie.

- **`components/gift-items/AjouterArticleForm.tsx`** : overlay ajouté (`isPending` du
  `useTransition` déjà existant, scopé à `handleAnalyser`/"Récupérer le cadeau" — n'affecte pas le
  bouton "Ajouter à la liste", qui a son propre `pending` via `useFormStatus`), même langage visuel
  que les modales existantes (`ReservationModal`/`ContributionModal` : fond `bg-[#4A3529]/45`, carte
  crème `rounded-[28px]`). Texte : "Récupération des informations du cadeau… Ça peut prendre
  quelques secondes..." — 
  (implémentation interne, pas pertinente pour l'organisateur).
- **Testé** : `tsc`/`lint`/`build` propres. Rendu vérifié par capture d'écran (page de
  prévisualisation temporaire, supprimée ensuite) — overlay déclenché avec une URL volontairement
  lente à répondre pour capturer l'état "pending", conforme à la maquette voulue (fond atténué,
  spinner centré, message).

## Barre de progression globale pendant la navigation (20 août 2026)

Ajustement produit demandé par l'utilisateur : latence perceptible sur la plupart des changements
de page (navigation côté client entre routes de l'App Router), sans indicateur visuel que le clic a
bien été pris en compte pendant que la page suivante se prépare. Deux pistes comparées avec
l'utilisateur (démo interactive) : un indicateur localisé à côté du lien cliqué (`useLinkStatus`,
hook natif Next.js, mais à poser lien par lien) versus une fine barre de progression globale en haut
de l'écran, visible sur toute navigation sans rien changer par ailleurs. **Décision : la barre
globale**, pour couvrir "la plupart des pages" en un seul point d'intégration plutôt que de retoucher
chaque lien de navigation individuellement.

- **Librairie** : `nextjs-toploader` (wrapper autour de nprogress pour l'App Router,
  `peerDependencies` `next >= 6.0.0` / `react >= 16.0.0` — pas de blocage de version avec Next
  16.3/React 19.2 déjà en place, même si la description du package ne mentionne explicitement que
  Next 14/15 comme testés : à vérifier visuellement après installation plutôt qu'à supposer un souci).
- **Intégration** : un seul point, `app/layout.tsx` (Server Component racine) — importer
  `NextTopLoader` (Client Component fourni par la librairie, s'importe normalement dans un Server
  Component parent, aucun changement de structure nécessaire) et le poser juste avant
  `<BandeauEnvironnement />` ou juste après, dans `<body>`.
- **Réglages** à passer en props, cohérents avec l'identité visuelle déjà en place (voir "Identité
  visuelle" en tête de ce fichier) :
  - `color="#E8734A"` (corail, même valeur que partout ailleurs dans le produit)
  - `showSpinner={false}` — pas de petit spinner en coin d'écran fourni par défaut par la librairie,
    ça ferait doublon avec `KdovieSpinner` déjà posé sur les boutons à état d'attente du produit.
  - `shadow={false}` — la librairie ajoute une lueur sous la barre par défaut, à désactiver pour
    rester cohérent avec l'absence de gradient/ombre/glow dans le reste de l'identité Kdovie.
  - `height={3}` (px) — fine et discrète, conforme à la demande initiale.
- **Point d'attention non testé** : sur les déploiements où `BandeauEnvironnement` s'affiche (toute
  branche différente de `main`, voir "Environnements dev/prod séparés"), la barre de progression
  (`position: fixed`, tout en haut du viewport par défaut) et ce bandeau (en flux normal, juste sous
  `<body>`) vont se superposer visuellement le temps d'une navigation — pas un blocage, juste à
  vérifier à l'œil une fois posé sur l'environnement de dev, ajuster au besoin (ex. `zIndex` de
  `NextTopLoader`) si le rendu gêne.
- **Comportement attendu** : la barre ne doit apparaître que sur une navigation côté client
  (changement de route via `<Link>`/`router.push`), pas sur un chargement de page complet
  (rafraîchissement navigateur) — comportement natif de la librairie, à confirmer visuellement plutôt
  qu'à supposer.
- **Aucun changement page par page** : contrairement à `useLinkStatus`, rien à toucher dans les
  composants de navigation existants (`NavConnecte`, liens du dashboard, etc.) — la barre s'applique
  automatiquement à toute l'app une fois posée dans le layout racine.

**Statut : implémenté et testé le 24 août 2026, puis retiré le même jour sur retour d'usage** —
voir "Indicateur de navigation localisé au lien cliqué, avec `useLinkStatus`" plus bas, qui la
remplace entièrement (`nextjs-toploader` désinstallé, `app/layout.tsx` revenu à son état d'avant).
Le paragraphe ci-dessous décrit l'implémentation telle qu'elle a existé un temps, gardé pour
l'historique.

`nextjs-toploader` installé (aucun conflit de
peer dependency avec Next 16.3/React 19.2), posé dans `app/layout.tsx` juste avant
`<BandeauEnvironnement />`, réglages exactement conformes à la demande (`color="#E8734A"`,
`showSpinner={false}`, `shadow={false}`, `height={3}`).

- **Testé réellement** (pas seulement `tsc`/`lint`/`build` propres, aussi vérifiés) : navigation
  côté client déclenchée par un vrai clic sur un `<Link>`, réseau ralenti via CDP (Playwright) pour
  rendre la fenêtre de navigation observable plutôt que de deviner un délai de screenshot — confirmé
  par inspection directe du DOM (élément `#nprogress` créé pendant la navigation, disparu une fois
  arrivé) que la barre : s'anime bien pendant une navigation côté client (`transform:
  translate3d(...)` progressant vers 0) ; a la bonne couleur (`rgb(232, 115, 74)` = `#E8734A`),
  la bonne hauteur (`3px`), aucune ombre (`box-shadow: none`) et aucun spinner (`.spinner` absent
  du DOM) — les 4 réglages demandés confirmés appliqués, pas juste passés en props sans effet.
- **Superposition avec `BandeauEnvironnement` vérifiée** (en simulant `VERCEL_GIT_COMMIT_REF=dev`
  localement, seul moyen de le faire apparaître hors déploiement réel) : la barre (`position: fixed;
  top: 0`) chevauche bien le tout début du bandeau pendant la navigation, comme anticipé dans le
  cadrage — mais l'effet est subtil (à peine perceptible sur capture d'écran zoomée, fraction de
  seconde le temps d'une navigation) et jugé non gênant en l'état ; pas de `zIndex` ajouté, à
  reconsidérer si l'utilisateur le trouve gênant une fois vu en conditions réelles sur la preview
  dev.
- Comportement natif confirmé : la barre n'apparaît que sur une navigation côté client (`<Link>`),
  pas testé explicitement sur un rechargement complet du navigateur mais la librairie ne s'y déclenche
  par construction que via les hooks de routage Next.js, pas sur un chargement de document.

**Retour d'usage (24 août 2026) : rendu jugé insatisfaisant par l'utilisateur en conditions
réelles** ("ne rend pas bien", sans plus de détail technique). Décision : abandonner la barre
globale, revenir à la piste écartée initialement dans le cadrage du 20 août — l'indicateur localisé
à côté du lien cliqué (`useLinkStatus`), voir la nouvelle section ci-dessous. `nextjs-toploader` à
désinstaller entièrement plutôt que laissé inactif : retirer la dépendance du `package.json`, retirer
`<NextTopLoader />` de `app/layout.tsx`. Ne pas réintroduire cette piste sans un nouveau retour
d'usage positif.

## Indicateur de navigation localisé au lien cliqué, avec `useLinkStatus` (24 août 2026)

Remplace la barre de progression globale ci-dessus, écartée sur retour d'usage. Reprend la seconde
piste déjà comparée dans le cadrage initial (démo interactive des deux options) : au lieu d'un
indicateur unique couvrant toute la page, un petit spinner apparaît directement à côté du lien sur
lequel l'organisateur vient de cliquer, pendant que la page suivante se prépare.

- **Mécanisme** : `useLinkStatus`, hook natif Next.js (pas de nouvelle dépendance, contrairement à
  `nextjs-toploader`) — doit être appelé depuis un composant **descendant** d'un `<Link>`, jamais sur
  `Link` lui-même. Renvoie `{ pending: boolean }`, vrai entre le clic et l'arrivée sur la nouvelle
  route.
- **Nouveau composant** `components/ui/StatutLien.tsx` : un petit composant client qui appelle
  `useLinkStatus()` et affiche `KdovieSpinner` (`components/ui/KdovieSpinner.tsx`, déjà le spinner
  canonique du produit — à réutiliser tel quel, pas en réinventer un autre) quand `pending` est vrai.
  Prend un prop `variant` (`"light" | "dark"`, même logique que `KdovieSpinner`) pour s'adapter au
  fond du lien concerné (fond clair vs bouton plein corail).
  - **Éviter le flash sur les navigations rapides** (recommandation officielle Next.js) : ne pas
    monter/démonter le spinner conditionnellement (`{pending && <KdovieSpinner />}`, qui provoque un
    saut de mise en page) — toujours le rendre, et faire varier son opacité avec un léger délai
    d'apparition (~100-150ms) avant de le rendre visible, pour qu'il ne clignote pas sur les
    navigations déjà quasi instantanées.
- **Usage** : ajouté comme enfant supplémentaire à l'intérieur des `<Link>` concernés, ex.
  `<Link href="/compte">Mes listes<StatutLien /></Link>` — aucun remplacement du composant `Link`
  existant nécessaire, juste un enfant en plus dans les endroits ciblés.
- **Portée volontairement limitée** aux points de navigation les plus cliqués plutôt qu'à tous les
  `<Link>` du produit (contrairement à la barre globale, `useLinkStatus` se pose lien par lien — pas
  de raison de l'ajouter partout, y compris sur des liens de pied de page rarement cliqués) :
  - `components/layout/NavConnecte.tsx` : les deux liens "Mes listes" et "Mon compte", présents sur
    toutes les pages pour un organisateur connecté — le point de navigation le plus fréquent du
    produit.
  - `app/compte/page.tsx`, bouton "Gérer"/lien de chaque carte de liste vers
    `/compte/evenements/${event.slug}` (actuellement lignes ~341-344) — deuxième point le plus
    cliqué, une carte par liste sur le tableau de bord.
  - Hors périmètre pour cette première passe : liens de pied de page (Aide/Contact/mentions légales),
    boutons "+ Nouvelle liste" (`/compte/evenements/nouveau`, plusieurs endroits sur `/compte`) —
    moins fréquemment cliqués, à étendre plus tard si l'utilisateur le souhaite une fois le rendu
    validé sur les deux points ci-dessus.

**Statut (première passe, avant l'extension aux autres boutons ci-dessous) : implémenté et testé
(24 août 2026).** `nextjs-toploader` entièrement retiré (désinstallé, `app/layout.tsx` revenu à son
état d'avant la barre globale). `components/ui/StatutLien.tsx` posé sur les 3 liens prévus : "Mes
listes" et "Mon compte" (`NavConnecte.tsx`), "Ouvrir la liste" sur chaque carte du dashboard
(`app/compte/page.tsx`).

- Détail d'implémentation qui a nécessité un ajustement : `setVisible(false)` appelé directement
  dans le corps synchrone du `useEffect` déclenchait l'erreur ESLint
  `react-hooks/set-state-in-effect` (cascading renders). Corrigé en déplaçant ce `setVisible(false)`
  dans la fonction de nettoyage de l'effet plutôt que dans son corps — React l'exécute
  automatiquement juste avant que l'effet ne se rejoue quand `pending` repasse à `false`, résultat
  identique (le spinner redisparaît immédiatement à l'arrivée sur la nouvelle page) sans déclencher
  la règle.
- **Testé réellement** (pas seulement `tsc`/`lint`/`build` propres) : page de prévisualisation
  temporaire (supprimée ensuite) avec `NavConnecte` et un lien "Ouvrir la liste" identiques aux
  vrais, réseau ralenti via CDP (Playwright) pour observer la fenêtre de pending. Confirmé par
  capture d'écran que le spinner apparaît bien à côté de "Mes listes" pendant la navigation, sans
  saut de mise en page (l'espace est déjà réservé au repos, seule l'opacité change). Confirmé aussi
  par lecture directe de `getComputedStyle(...).opacity` dans le DOM : `0` à 50ms après le clic
  (avant le délai), `1` à ~300ms (après) — le comportement anti-clignotement fonctionne exactement
  comme prévu, pas seulement en apparence sur une capture d'écran.

### Extension aux autres boutons de navigation (24 août 2026)

Rendu validé sur les deux premiers points, l'utilisateur demande d'étendre `StatutLien` (déjà posé,
voir ci-dessus) à tous les **boutons** de navigation stylés — pas les simples liens de texte de pied
de page (Aide/Contact/mentions légales/CGU/CGV, "Retour à l'accueil", logo → accueil), qui restent
hors périmètre : bien moins cliqués, et l'ajouter partout gonflerait inutilement une dizaine de
fichiers pour un gain quasi nul. Si l'utilisateur veut aussi les couvrir un jour, l'ajouter au cas
par cas plutôt qu'en masse.

Boutons stylés (`bg-corail`/CTA) à couvrir, tous dans `app/compte/page.tsx` sauf le dernier :

- Ligne ~199-204 : "+ Nouvelle liste" (bouton d'en-tête du dashboard).
- Ligne ~221-226 : "Activer ma cagnotte"/"Terminer la vérification" (bandeau d'incitation Stripe,
  voir "Bandeau d'incitation à activer sa cagnotte Stripe sur /compte") → `/compte/profil`.
- Ligne ~257 et suivantes : "Ajouter un cadeau en un lien" (`lienAjoutRapide`, carte de raccourci).
- Ligne ~272-273 : variante "+ Nouvelle liste" (carte "liste simple").
- Ligne ~356-357 : variante "+ Nouvelle liste" (état vide, aucune liste créée).
- `components/accueil/AccueilClient.tsx`, ligne ~260-261 : bouton principal vers `/connexion` sur la
  page d'accueil — première action d'un nouvel organisateur, vaut la peine même si hors du compte.

Même mécanique que les deux premiers points : `<StatutLien variant="dark" />` en enfant du `<Link>`
(variante `"dark"` puisque ce sont tous des boutons pleins corail, cohérent avec `KdovieSpinner` —
`variant="light"` reste réservé aux liens sur fond clair comme `NavConnecte`).

**Statut : implémenté et testé (24 août 2026).** `StatutLien` posé sur les 6 boutons prévus dans
`app/compte/page.tsx` (5) et `components/accueil/AccueilClient.tsx` (1, le bouton d'en-tête
"Créer ma liste" — les deux autres occurrences de `lienNouvelleListe` plus bas sur la page d'accueil
restent hors périmètre, non demandées).

- **Écart avec le brief corrigé après relecture du code réel** : contrairement à ce que supposait le
  cadrage ("tous... `bg-corail`"), deux des boutons listés ne sont pas des boutons pleins corail —
  "Créer une liste simple" est en fond `bg-creme` (bordure claire), et "Créer ma première liste" est
  en fond `bg-jaune`. Posé `<StatutLien />` (variante `"light"` par défaut) sur ces deux-là plutôt
  que `variant="dark"`, cohérent avec la règle déjà énoncée dans la section précédente ("`dark`
  réservé aux boutons pleins corail, `light` pour tout fond clair") — vérifié visuellement que les
  deux variantes restent lisibles sur leurs fonds respectifs. Les 4 autres boutons (tous
  effectivement `bg-corail`) utilisent `variant="dark"` comme prévu.
- **Testé réellement** : page de prévisualisation temporaire (supprimée ensuite) avec les 3 styles de
  bouton réellement utilisés (corail, crème à bordure, jaune), réseau ralenti via CDP — capture
  d'écran au repos (aucun spinner visible, pas de distorsion de mise en page) et en pending pour
  chacun des trois (spinner visible et lisible dans les 3 cas). `tsc`/`lint`/`build` propres.

## Bug lien magique grillé par un pré-scan automatique (24 août 2026)

Signalé par l'utilisateur en conditions réelles sur `kdovie.com` : e-mail de connexion bien reçu,
mais coller le lien dans le même onglet du même navigateur ramène systématiquement sur `/connexion`
au lieu de connecter.

**Cause identifiée** (confirmée par test réel, pas une supposition) : le lien envoyé par e-mail
pointait directement vers l'endpoint Supabase natif `<projet>.supabase.co/auth/v1/verify?token=...`
(voir `app/api/auth/send-email/route.ts`) — un lien qui authentifie dès qu'il est visité, même par
une simple requête GET automatique. Beaucoup de clients mail (Gmail en tête, cas documenté ailleurs
que dans ce projet) "pré-visitent" automatiquement les liens reçus pour les scanner (anti-phishing),
avant même que l'utilisateur ne clique. Le `token_hash` du lien magique étant à usage unique, ce
pré-scan le grille silencieusement — le clic réel de l'utilisateur juste après tombe alors sur un
lien déjà consommé, Supabase redirige vers `redirect_to` sans `code`/avec une erreur, et
`app/auth/callback/route.ts` retombait sur `/connexion?erreur=lien_invalide` sans distinguer ce cas
d'un vrai lien expiré.

**Correctif** : le lien envoyé par e-mail pointe désormais vers une page Kdovie
(`/auth/confirmer?token_hash=...&type=...&next=...`) qui affiche un bouton "Me connecter" — une
simple visite GET de cette page (donc un pré-scan automatique) n'authentifie personne, seul un vrai
clic déclenche la Server Action `confirmerConnexion` (`app/auth/confirmer/actions.ts`) qui appelle
`supabase.auth.verifyOtp({ token_hash, type })` (crée la session directement, même mécanisme cookie
que l'ancien `exchangeCodeForSession`) — reprend telle quelle la logique déjà en place
(`compteDesactive`, `envoyerBienvenueSiPremiereConnexion`).

- **`app/api/auth/send-email/route.ts`** : construit `confirmationUrl` à partir de
  `email_data.redirect_to` (déjà présent dans la charge utile du hook, contient l'origine réelle et
  le `next` d'origine — pas besoin d'une nouvelle variable d'environnement pour l'origine du site).
- **`app/auth/confirmer/page.tsx`** (nouvelle page, réutilise `PageLegale` pour l'en-tête/pied de
  page) + **`components/auth/ConfirmerConnexionButton.tsx`** (bouton avec état d'attente, même
  patron que les autres boutons de formulaire du produit).
- **`proxy.ts`** : exclusion de maintenance élargie de `/auth/callback` à tout `/auth` (couvre donc
  aussi `/auth/confirmer`), même raison que `/connexion` — cette page a sa propre logique de
  validation, l'exclure ne fuite rien.
- **`app/auth/callback/route.ts` volontairement conservé, pas supprimé** : les liens déjà envoyés
  avant ce correctif (valables 1h) pointent encore vers l'ancien mécanisme — le supprimer aurait
  cassé toute connexion en cours pour quiconque a un e-mail non encore cliqué dans sa boîte au
  moment du déploiement. Purement mort après la fenêtre de validité des liens déjà en circulation,
  peut être nettoyé plus tard sans urgence. `components/auth/ConnexionForm.tsx` inchangé : son
  `emailRedirectTo` (`/auth/callback?next=...`) n'est plus jamais visité dans le nouveau flux,
  seulement utilisé comme porteur de données (origine + `next`) via `email_data.redirect_to` côté
  hook — renommer n'apportait rien.
- **Testé réellement, de bout en bout, avec de vrais comptes créés puis supprimés côté Supabase
  prod** (`admin.generateLink` pour obtenir un vrai `token_hash`, navigateur réel via Playwright,
  jamais de réimplémentation/mock) :
  - Repéré au passage un piège dans le test lui-même, instructif : Supabase renvoie
    `verification_type: "signup"` (pas `"magiclink"`) pour tout premier lien d'un e-mail inédit —
    déjà documenté ailleurs dans ce fichier pour le hook d'envoi, désormais aussi vérifié pour
    `verifyOtp` lui-même (`type` doit correspondre exactement à ce `verification_type`, pas à un
    type générique supposé).
  - Scénario "premier lien" (`verification_type: signup`) : clic sur "Me connecter" → redirection
    vers `/compte`, cookie de session Supabase posé. Fonctionne.
  - Scénario "compte existant, nouveau lien" (`verification_type: magiclink`, cas réel de
    l'utilisateur) : même résultat, fonctionne.
  - **Scénario du bug lui-même reproduit et corrigé** : une simple visite GET de
    `/auth/confirmer?token_hash=...` (simulant le pré-scan d'un client mail) n'authentifie
    personne et ne consomme rien ; le clic réel juste après réussit normalement.
  - Protection à usage unique toujours effective : réutiliser le même lien après un clic réussi
    échoue proprement (`/connexion?erreur=lien_invalide`), pas de faille de rejouabilité introduite
    par le correctif.
  - `tsc`/`lint`/`build` propres.

## Refonte visuelle de la page /auth/confirmer (24 août 2026)

Suite à la question posée avec l'utilisateur sur l'auto-redirect (voir "Bug lien magique grillé par
un pré-scan automatique" ci-dessus) : **le mécanisme reste inchangé**, décision explicite — on garde
le bouton "Me connecter" avec un vrai clic obligatoire, seule vraie protection fiable contre le
pré-scan automatique des clients mail (Gmail et consorts). Ne pas revenir sur ce point sans en
rediscuter.

Ce qui doit changer : l'esthétique et le texte de cette page (`app/auth/confirmer/page.tsx` +
`components/auth/ConfirmerConnexionButton.tsx`), jugés trop génériques aujourd'hui — la page
réutilise telle quelle l'ossature sobre `PageLegale` (pensée pour mentions légales/CGU/CGV/Aide),
avec juste un titre, un paragraphe et un bouton pleine largeur. Pas le traitement chaleureux qu'on
donne d'habitude aux moments clés du parcours (ex. la page d'annulation de réservation
`/liste/[slug]/annuler/[reservationId]`, ou les états de confirmation après réservation/cotisation).

- **Contenu texte** : à revoir, le "Pour votre sécurité, confirmez que c'est bien vous qui avez
  demandé ce lien" est correct mais froid/clinique — reformuler dans le ton chaleureux habituel du
  produit (voir le reste des textes de `/compte/profil`, des emails transactionnels...), sans jargon
  sécurité inutile pour l'utilisateur final.
- **Esthétique** : à concevoir à l'implémentation plutôt qu'à figer ici dans le détail — l'utilisateur
  n'a pas donné de direction précise, juste le constat que c'est trop nu aujourd'hui. Pistes possibles
  à explorer : sortir de l'ossature `PageLegale` au profit d'une mise en page centrée façon "moment"
  (carte crème centrée, logo, pas de pied de page complet avec tous les liens légaux qui n'ont pas
  leur place ici), une icône ou un visuel de bienvenue, un texte d'attente qui prépare au clic plutôt
  qu'un avertissement sécurité.
- Les deux écrans existants de cette page (lien invalide / lien valide en attente de clic) doivent
  tous les deux être repris dans cette refonte, pas seulement le second.

**Hors périmètre** : le mécanisme lui-même (`confirmerConnexion`, `verifyOtp`, la nécessité du clic)
— uniquement l'habillage.

**Statut : implémenté et testé (25 août 2026).** `app/auth/confirmer/page.tsx` sort de l'ossature
`PageLegale` au profit d'une mise en page "moment" reprise telle quelle de
`/liste/[slug]/annuler/[reservationId]` (carte blanche centrée `max-w-[560px]`, icône dans un badge
crème, titre, texte, action — en-tête réduit au logo seul, pied de page minimal sans nav complète).
Les deux écrans repris :

- **Lien valide** : icône 👋, titre "Plus qu'un clic !", texte "Votre lien est bien arrivé. Cliquez
  ci-dessous pour rejoindre votre compte Kdovie." — plus aucune mention de sécurité/vérification.
- **Lien invalide** : icône 🔗 (même pictogramme que l'état équivalent de la page d'annulation de
  réservation, cohérence d'iconographie), titre "Ce lien ne fonctionne plus", texte "Il a peut-être
  déjà été utilisé, ou il a expiré — demandez-en un nouveau, ça ne prend qu'un instant."
- `components/auth/ConfirmerConnexionButton.tsx` : bouton resserré au contenu (`inline-flex`,
  `px-6.5 py-4`) au lieu de pleine largeur, cohérent avec le bouton "Oui, annuler ma réservation" de
  la page de référence — l'ancienne version pleine largeur était dimensionnée pour l'ossature
  `PageLegale` plus étroite, devenue inutile.
- **Testé réellement** : rendu des deux états vérifié par capture d'écran. Mécanisme retesté de bout
  en bout après la refonte visuelle (hors périmètre de cette tâche, mais vérifié pour ne rien avoir
  cassé) — vrai compte Supabase créé via `admin.generateLink`, clic réel sur "Me connecter" via
  Playwright, session confirmée (cookie posé, redirection vers `/compte`), compte de test supprimé
  ensuite. `tsc`/`lint`/`build` propres.

## Recherche publique d'organisateurs par nom et ville (25 août 2026)

Nouvelle fonctionnalité, absente du périmètre initial : aujourd'hui, une liste n'est jamais
atteignable autrement que par le lien direct partagé par l'organisateur — pas de moyen de
retrouver la liste de quelqu'un si on n'a pas reçu ce lien. Décisions actées avec l'utilisateur
(la recherche par code postal avec suggestion de ville, ci-dessous, referme le dernier point resté
ouvert) :

- **Le pseudo disparaît au profit du prénom.** `profiles.display_name` reste en base telle quelle
  (rien à migrer rétroactivement) mais n'est plus utilisée dans l'UI, dépréciée plutôt que
  supprimée. Le prénom (`profiles.first_name`, nouveau champ) la remplace partout où le pseudo
  apparaissait : dashboard ("Bonjour {pseudo}"), pseudo public sur `/liste/[slug]` ("liste de
  {pseudo}", voir "Pseudo public sur la page liste"), etc.
- **Nouveaux champs sur `/compte/profil`** : prénom (`first_name`, obligatoire), nom
  (`last_name`, obligatoire dès qu'on veut être trouvable — jamais affiché en entier
  publiquement, voir "Affichage en résultat" plus bas), code postal + ville (`postal_code`/`city`,
  facultatifs, uniquement nécessaires si la recherche publique est activée).
- **Visibilité dans la recherche : opt-in explicite**, case à cocher séparée non cochée par
  défaut sur `/compte/profil` (ex. "Me rendre trouvable dans la recherche publique — prénom et
  ville visibles"). Distinct de tout consentement RGPD plus général déjà évoqué comme sujet à
  traiter dès la conception (voir "Points d'attention techniques" ci-dessous) — celui-ci reste à
  traiter séparément, pas remplacé par cette case.
- **Nouvelle page publique `/recherche`**, sans compte nécessaire. Deux champs requis
  **ensemble**, jamais l'un sans l'autre (pour ne pas devenir un annuaire consultable en vrac) :
  prénom-ou-nom (recherche partielle, insensible à la casse) et ville.
- **Saisie de la ville par code postal, avec suggestion automatique** (précision demandée par
  l'utilisateur le 25 août 2026, remplace un simple champ ville en texte libre) : l'utilisateur
  tape son code postal, une liste des communes correspondantes s'affiche en suggestion (un code
  postal français peut couvrir plusieurs communes) et il sélectionne la bonne — même mécanisme
  des deux côtés, à la fois pour renseigner sa ville sur `/compte/profil` et pour chercher sur
  `/recherche`. Source de données à confirmer à l'implémentation (l'API Adresse du gouvernement,
  `api-adresse.data.gouv.fr`, gratuite et sans clé, est le choix par défaut naturel en France pour
  ce genre d'autocomplétion — à vérifier que c'est toujours la meilleure option disponible plutôt
  qu'à figer ce choix ici). Stocké en base : code postal + nom de ville retenus (deux colonnes
  texte simples), pas de dépendance à un code INSEE externe, pour ne pas complexifier le MVP.
- **Résultats** : uniquement les listes ouvertes de l'organisateur trouvé (`status = 'ouverte'`,
  `deleted_at is null`) — jamais un brouillon, cohérent avec le principe déjà en place qu'un
  brouillon n'est visible à personne d'autre que l'organisateur.
- **Affichage en résultat de recherche** : prénom en entier + nom en entier
  (ex. "Thierry Lachat") (aucun email exposé côté public).
- **Emplacement du lien vers `/recherche`** : pied de page + page d'accueil uniquement — pas un
  troisième lien dans `NavConnecte`, qui reste à exactement deux éléments ("Mes listes"/"Mon
  compte") conformément à la règle déjà actée dans "En-tête unifié pour les organisateurs
  connectés" ("Rien d'autre dans cette zone").
- **Badge d'incitation sur `/compte`** : pour un organisateur qui n'a pas encore activé la
  visibilité dans la recherche, un encart discret l'invite à le faire — même famille visuelle que
  le bandeau d'incitation Stripe déjà en place (voir "Bandeau d'incitation à activer sa cagnotte
  Stripe sur /compte"), simple incitation, jamais un blocage.

**Migration** `0021_profiles_search_fields.sql` : nouvelles colonnes `profiles.first_name`,
`profiles.last_name`, `profiles.postal_code`, `profiles.city`, `profiles.searchable` (boolean,
défaut `false`). Nouvelle policy RLS publique sur `profiles`, limitée aux colonnes nécessaires à
l'affichage des résultats (`first_name`, `last_name`, `city`) et restreinte aux lignes
`searchable = true` — même schéma restrictif que la policy déjà en place pour `display_name`
(voir "Pseudo public sur la page liste"), l'initiale du nom se calculant côté app à partir de
`last_name`, pas en RLS.

**Hors périmètre pour cette tâche** : suggestion de villes par géolocalisation, recherche par
rayon de distance, tri des résultats par pertinence au-delà d'une correspondance simple.

**Statut : implémenté et validé de bout en bout avec de vraies données (25 août 2026).** Migration
`0021` appliquée par l'utilisateur sur les deux bases, confirmé par requête REST directe (colonnes
`profiles` présentes, `search_organizers` appelable) avant tout test applicatif.

- **Écart assumé par rapport au cadrage, pour une vraie raison de sécurité** : le cadrage proposait
  "une nouvelle policy RLS publique... restreinte aux lignes `searchable = true` — même schéma
  restrictif que la policy déjà en place pour `display_name`". En pratique, cette approche ne
  fonctionne pas : les policies SELECT permissives se combinent par OR au niveau de la ligne, et la
  policy déjà en place `profiles_select_public_display_name` (migration 0008) a `using (true)` —
  une fois `first_name`/`last_name`/`city` accordés en colonne à `anon`, cette policy existante les
  rendrait visibles pour **toutes** les lignes, pas seulement `searchable = true` (un grant de
  colonne n'est jamais lié à une policy précise, seulement à la ligne résultante). Implémenté à la
  place via une fonction `security definer` (`search_organizers`, même patron que
  `reserve_gift_item`/`confirm_contribution`/`cancel_reservation` déjà en place) qui applique le
  filtre elle-même, indépendamment de toute policy RLS — aucune nouvelle colonne accordée à `anon`
  sur `profiles`, le risque de fuite est structurellement écarté plutôt que dépendant d'une
  combinaison de policies correcte.
- **Migration `0021_profiles_search_fields.sql`** (écrite ; **appliquée depuis sur les deux
  bases**, voir "Statut" plus bas dans cette même section) : `profiles.first_name`/`last_name`/`postal_code`/`city`/`searchable` (`searchable` défaut
  `false`), fonction `search_organizers(p_query, p_city)`.
- **`components/ui/RechercheVille.tsx`** : composant partagé code postal + ville, réutilisé sur
  `/compte/profil` (`IdentiteCard`) et `/recherche`. Champs cachés pour un `<form>` natif (comme
  `/recherche`) **et** un callback `onChange` optionnel pour un parent qui pilote sa soumission en
  JS (comme `IdentiteCard`, `useTransition` + appel direct — convention déjà en place dans ce
  produit, voir `ContactForm`) — les deux mécanismes cohabitent sans dupliquer la logique
  d'autocomplétion. Champs `properties.postcode`/`properties.city` de l'API Adresse
  (`api-adresse.data.gouv.fr`) confirmés par appel réel, pas devinés depuis la doc.
- **`components/compte/IdentiteCard.tsx`** remplace `components/compte/PseudoCard.tsx` (supprimé) ;
  **`app/compte/profil/actions.ts`** : `updateIdentite` remplace `updateDisplayName`, revalide
  côté serveur la même règle que côté client (nom + ville obligatoires si `searchable`).
- **Pseudo → prénom, remplacé dans toutes les surfaces déjà identifiées** : `app/page.tsx`,
  `app/connexion/page.tsx`, `app/liste/[slug]/page.tsx`, `app/compte/page.tsx` (et sa nouvelle
  logique de prénom simplifiée — `nomAffiche`/`split` devenus inutiles, `first_name` est déjà le
  prénom), `app/compte/profil/page.tsx`, `app/compte/evenements/nouveau/page.tsx`,
  `app/compte/evenements/[slug]/page.tsx`, `app/compte/evenements/[slug]/invite-actions.ts`, et les
  5 pages sobres via `PageLegale` (`aide`/`contact`/`cgu`/`cgv`/`mentions-legales`).
  **Volontairement laissé de côté** : les vues admin (`/admin/listes`, `/admin/cotisations`,
  `/admin/organisateurs`, `OrganisateurCard`) continuent d'utiliser `display_name` — outil interne
  non public/non organisateur-facing, hors du "partout où le pseudo apparaissait" au sens visé par
  le cadrage ; `profiles.display_name` reste en base de toute façon, rien ne casse. À revisiter si
  l'utilisateur veut la cohérence complète.
- **Lien `/recherche`** posé dans les 10 pieds de page du produit (via `LiensLegaux`/`PageLegale`
  pour la plupart, plus les 2 footers qui n'utilisaient pas ce composant partagé) **et** dans la nav
  principale de la page d'accueil (pas seulement son pied de page) — correspond à "pied de page +
  page d'accueil" du cadrage, lu comme deux emplacements distincts plutôt qu'un seul. Toujours
  absent de `NavConnecte`, comme demandé.
- **Bandeau d'incitation sur `/compte`** : même famille visuelle que le bandeau Stripe existant,
  affiché quand `!profile?.searchable`.
- **Testé réellement** : `tsc`/`lint`/`build` propres à chaque étape (un ajustement nécessaire dans
  `RechercheVille.tsx`, même piège `react-hooks/set-state-in-effect` que `StatutLien.tsx` — corrigé
  en déplaçant le `setState` synchrone dans le `onChange` de l'input plutôt que le corps de
  l'effet). Autocomplétion testée avec de vrais appels à l'API Adresse (pas mockés) : `01000`
  renvoie bien "Bourg-en-Bresse" et "Saint-Denis-lès-Bourg" en options du `<select>`. `IdentiteCard`
  vérifié par capture d'écran (état par défaut + validation cliente quand "trouvable" est coché sans
  nom/ville).
- **`search_organizers` validé de bout en bout après application de la migration**, avec un vrai
  compte de test créé puis supprimé (jamais de réimplémentation, la vraie fonction RPC à chaque
  fois) sur les deux bases :
  - Recherche par prénom et par nom, insensible à la casse, tous deux trouvent la bonne liste.
  - Mauvaise ville → aucun résultat (le filtre ville fonctionne).
  - Une seconde liste du même organisateur en `brouillon` n'apparaît jamais dans les résultats —
    seules les listes `ouverte` remontent.
  - `searchable = false` → plus aucun résultat, même requête, même ville — l'opt-in est
    structurellement respecté, pas seulement par convention côté app.
  - Chaîne complète de la vraie page testée (pas juste la fonction RPC isolée) : `/recherche?q=...&city=...`
    contre un vrai compte de test sur prod, capture d'écran à l'appui — la carte de résultat affiche
    correctement l'icône du type de liste, le nom de la liste, et "Prénom Nom · Type".
  - État de test restauré à l'identique après chaque vérification (comptes de test supprimés,
    confirmé par une recherche vide en suivi).

**Recherche par nom de ville (14 novembre 2026)** : sur `/recherche`, le champ « Ville » se remplit
désormais en tapant le **nom** de la ville (les visiteurs ne connaissent pas le code postal de leurs
proches) — `components/ui/RechercheVilleParNom.tsx`, suggestions API Adresse (`type=municipality`,
`autocomplete=1`) avec le département en repère, navigation clavier, et calage automatique sur la
commune correspondante en quittant le champ (« lyon » → « Lyon ») puisque `search_organizers`
compare la ville à l'identique. `/compte/profil` garde la saisie par code postal (l'organisateur
connaît le sien). Arrondissements ramenés à la ville (`lib/commune.ts`, « Lyon 3e Arrondissement »
→ « Lyon ») des deux côtés pour qu'un organisateur d'arrondissement soit trouvé en tapant « Lyon ».
Aucune migration.

**Recherche aussi sur le nom de la liste (15 novembre 2026)** : le champ « Prénom, nom ou nom de la
liste » de `/recherche` cherche désormais aussi dans `events.name` (ex. « Noël », « Wishlist ») et
dans le nom complet (« Dorine Hazard », qui ne correspondait ni au prénom seul ni au nom seul).
Migration `0027_search_organizers_list_name.sql` (`create or replace` de `search_organizers`, même
signature, mêmes garde-fous : `searchable = true`, ville exacte, listes ouvertes non supprimées).
**Appliquée en prod le 15 novembre 2026** — par erreur avant le feu vert : la base de dev était en
pause (projet gratuit mis en veille), le `supabase link` vers dev a échoué silencieusement et le
`db push` a visé la prod restée liée. Vérifiée en prod (`migration list` : 0027 local = remote ;
appels RPC anonymes OK). **Pas appliquée sur dev** : la base de dev est en pause et ne peut pas
être réactivée sur l'offre gratuite Supabase (décision utilisateur du 15 novembre 2026 : « on reste
sur la prod pour le moment », voir "Environnements dev/prod séparés"). Leçon : toujours vérifier `supabase/.temp/project-ref`
après un `link`, ne jamais enchaîner `link && push` sans contrôler la sortie du `link`.

**Fenêtre « Vos proches ne peuvent pas vous trouver » (15 novembre 2026)** : sur `/compte`, si
l'organisateur a au moins une liste ouverte mais `profiles.searchable = false`, une fenêtre
(`components/compte/RappelRecherchePopup.tsx`, même mécanique que le rappel « brouillon » :
`role="dialog"`, focus piégé, Échap = « Plus tard », « Plus tard » mémorisé pour la session dans
`sessionStorage` sous `kdovie-rappel-recherche`) explique que ses listes ne sont retrouvables
qu'avec le lien. Bouton « Me rendre trouvable » → `/compte/profil#recherche-publique` (ancre posée
sur `IdentiteCard`), où il renseigne prénom, nom, ville et coche la case. Vouvoiement, comme le
reste du tableau de bord. Le petit bandeau « Publier mes listes » déjà en place reste affiché.

**Nom de famille facultatif même pour être trouvable (15 novembre 2026)** : décision utilisateur,
la recherche publique n'exige plus que la ville (prénom toujours obligatoire). Validation retirée
dans `IdentiteCard` et dans `updateIdentite` (`app/compte/profil/actions.ts`, revalidation serveur
conservée pour la ville). Aucune migration : `search_organizers` trouve déjà par prénom ou nom de
la liste, et l'affichage des résultats gère un nom absent. Remplace la règle du 25 août (« nom
obligatoire dès qu'on veut être trouvable »).

**Recherche sans accents, ville facultative (26 novembre 2026)** : décision utilisateur, constat
« Héloïse » introuvable (compte sans prénom/ville/case cochée, et recherche sensible aux accents).
Migration `0029_search_organizers_unaccent_city_optional.sql` (**appliquée en prod**, extension
`unaccent` dans le schéma `extensions`) : `search_organizers` compare prénom, nom, nom complet, nom
de la liste et ville sans accents ni casse ; la ville n'est plus obligatoire (vide = pas de filtre) ;
garde-fou anti-annuaire : au moins 3 caractères cherchés (vérifié en SQL et sur `/recherche`).
Côté profil, la ville n'est plus exigée pour cocher « Me rendre trouvable » (prénom seul suffit) —
remplace la règle du 25 août (« deux champs requis ensemble ») et celle du 15 novembre (ville
obligatoire). Testé en anonyme : « noel » trouve « Noël », « oceane » trouve « Liste Noël Océane »,
« th » ne renvoie rien. Pas appliquée sur dev (base en pause).

**Résultats de recherche : « Organisée par Prénom Nom (Ville) » (28 novembre 2026, décision
utilisateur)** : remplace « Prénom Nom · Type » sous le nom de chaque liste trouvée sur `/recherche`
(le type reste visible par l'icône). Nom et ville seulement s'ils sont renseignés, prénom passé par
`prenomAffiche`. Migration `0032_search_organizers_city.sql` : `search_organizers` renvoie aussi
`city` (drop + recréation, type de retour modifié ; logique de recherche de 0029 inchangée). Le code
tolère l'absence de la colonne (ville simplement non affichée).

## Fiabilisation du scraping multi-marchands (25 août 2026)

Retour d'usage de l'utilisateur : la récupération automatique des infos d'article (tâche #16, voir
"Scraping des métadonnées d'article" plus haut) fonctionne mal sur plusieurs sites testés en
conditions réelles, Décathlon et Jardiland nommément. Diagnostic mené depuis la session de cadrage
(pas Claude Code) — **avec une limite d'environnement importante à connaître avant de continuer ce
chantier** : cette session tourne dans un bac à sable réseau qui bloque les requêtes sortantes vers
des domaines arbitraires (proxy en liste blanche) — impossible d'y reproduire le `fetch()` serveur
exact de l'app (celui de `scrape-action.ts`) contre decathlon.fr, jardiland.com, etc. Le diagnostic
ci-dessous s'appuie donc sur un outil de lecture web à portée plus large mais qui ne restitue pas le
HTML brut (scripts/JSON-LD non visibles) — suffisant pour confirmer des symptômes réels, mais pas
pour calibrer précisément des sélecteurs CSS site par site. **La vérification empirique complète sur
les 50 sites, avec le vrai HTML brut et les vraies clés ScrapingAnt/Bright Data, reste à faire dans
Claude Code** (réseau non restreint) — protocole de test fourni en fin de section.

### Top 50 des sites e-commerce les plus utilisés en France (repère, pas testés un par un)

Compilé à partir de plusieurs classements d'audience (Médiamétrie/Fevad, Similarweb, ecommerceguide)
récents — ordre approximatif, utile comme liste de référence pour prioriser les futurs tests, pas
un classement figé au rang près :

Généralistes/marketplaces : Amazon, Cdiscount, Fnac, Leboncoin, Vinted, Temu, AliExpress, Shein,
Rakuten, Veepee, ManoMano, Darty. Bricolage/jardin/maison : Leroy Merlin, Castorama, Bricomarché,
Bricorama, IKEA, But, Conforama, Maisons du Monde, Jardiland, Truffaut, Botanic, Gamm Vert. Mode :
Zalando, La Redoute, Kiabi, C&A, H&M, Zara, Celio, Undiz, Petit Bateau. Sport : Decathlon,
Intersport, Go Sport, Nike. Culture/loisirs : Cultura, Micromania, Boulanger. Beauté : Sephora,
Nocibé, Yves Rocher. Enfant/jouets : King Jouet, JouéClub, Oxybul, Aubert, Autour de Bébé, Nature &
Découvertes. Alimentaire/grande distribution : E.Leclerc, Carrefour, Auchan, Intermarché. Voyage
(hors périmètre gift-list direct mais dans les classements d'audience généraux) : Booking, Airbnb,
SNCF Connect.

### Ce qui a été réellement observé (pas une supposition)

- **Décathlon** : la fiche produit testée (tapis de protection sol, Domyos) affiche dans le contenu
  récupéré le texte littéral `Prix ​​actuel {{currentPrice}}24,99 €` — un gabarit Vue/Nuxt non résolu
  accolé à la vraie valeur. Ça confirme deux choses à la fois : (1) le prix réel est bien présent
  côté serveur (pas besoin d'exécuter du JavaScript pour l'obtenir, contrairement à ce qu'on aurait
  pu craindre), mais (2) aucune des 4 couches déjà en place (JSON-LD, Open Graph, microdonnées,
  repli Amazon) ne le capture — le bloc de métadonnées récupéré ne contient ni `og:image` ni
  `og:price`/`product:price:amount`. Autrement dit : la donnée existe dans la page, notre parseur ne
  savait juste pas où la chercher. Un indice technique supplémentaire (balise `next-size-adjust`,
  signature de `next/font`) suggère un site construit sur Next.js — cohérent avec le correctif
  choisi ci-dessous.
- **Jardiland** : le prix réel (64,99 €) est bien présent et correctement affiché dans le contenu
  récupéré, mais rien ne prouve qu'il soit exposé en JSON-LD/OG/microdonnées plutôt qu'en simple
  texte visible sans balisage structuré — cas de figure que le parseur actuel ne sait pas non plus
  couvrir (aucune des 4 couches ne fait de repli sur du texte visible générique).
- **But.fr** : l'URL produit testée (trouvée via une recherche web, potentiellement un peu datée)
  a redirigé silencieusement vers la page de catégorie parente au lieu de renvoyer une erreur — le
  produit semble ne plus exister. Pas un bug du scraping en soi, mais un cas à surveiller : sur une
  redirection de ce type, `og:type` valait `website` plutôt que `product`, un signal exploitable
  pour repérer ce genre de faux positif (piste notée, pas implémentée — voir "Hors périmètre"
  ci-dessous).

### Correctifs apportés à `lib/scrape-article.ts` (implémentés et testés unitairement)

Deux familles de correctifs, dans l'ordre de priorité déjà documenté dans "Scraping des métadonnées
d'article" (JSON-LD → Open Graph → microdonnées → repli Amazon), avec deux nouvelles couches
ajoutées à la suite plutôt qu'en remplacement de l'existant :

1. **JSON-LD plus robuste** (ne change rien pour les sites déjà correctement scrapés, corrige des
   cas réels documentés en JSON-LD Product) :
   - Les noeuds `Product` imbriqués sous `mainEntity`/`itemOffered`/`about`/`subjectOf` (une page
     décrite comme `WebPage` contenant le produit en `mainEntity`, motif fréquent) sont maintenant
     repérés — avant, seul `@graph` était déplié.
   - Le prix est cherché dans `offers[].price`, `offers.priceSpecification.price`, et
     `AggregateOffer.lowPrice` (plusieurs vendeurs/variantes) — avant, seul `offers[0].price` direct
     était tenté, ce qui ratait tout produit dont le premier "offer" listé n'a pas de prix simple.
   - Si plusieurs noeuds `Product` existent sur la page (produit principal + suggestions en rich
     snippet), chacun est essayé jusqu'à trouver un résultat exploitable, au lieu de s'arrêter
     aveuglément au premier trouvé.
2. **Deux nouvelles couches de repli, après le repli Amazon existant, avant le `<title>` en dernier
   recours** :
   - **State embarqué Next.js/Nuxt.js** (`__NEXT_DATA__` / `window.__NUXT__`) : de plus en plus de
     sites français (Décathlon inclus, indice `next-size-adjust` observé) sont reconstruits sur ces
     frameworks et embarquent tout le state de la page en JSON pour l'hydratation côté client — déjà
     résolu côté serveur, donc plus fiable qu'un scan de texte visible, et ça comble précisément le
     cas Décathlon (prix présent en HTML mais hors de toute balise reconnue). Recherche bornée en
     profondeur (8 niveaux) d'un objet qui a à la fois un champ nom/titre et un champ prix
     plausible ; ne comble que les champs encore manquants, jamais n'écrase une valeur déjà trouvée
     par une couche plus fiable.
   - **Repli générique sur les sélecteurs de prix visibles** (`[itemprop="price"]`, `[data-price]`,
     `[class*="price"]` en excluant explicitement les classes qui sentent le prix barré/promo
     initial, `[data-testid*="price"]`) — **prix uniquement, jamais l'image** : un mauvais prix se
     détecte (par un contrôle humain sur le formulaire, déjà en place) alors qu'une mauvaise image
     (logo, bannière publicitaire) serait immédiatement plus gênante et moins évidente à repérer.
     Reprend la leçon déjà tirée du premier bug Amazon (voir "Prix Amazon réactivé") : jamais un
     sélecteur non scopé unique, toujours une liste où le premier résultat qui donne un prix
     *parsable* gagne, pas le premier élément qui matche juste le sélecteur.
- **Testé** : 10 cas unitaires exécutés directement contre la vraie fonction `parseArticleMetadata`
  (via `tsx`, pas une réimplémentation) — 6 cas couvrant les nouveaux comportements (mainEntity +
  AggregateOffer, priceSpecification imbriqué, repli `__NEXT_DATA__`, repli `window.__NUXT__`, repli
  générique sur sélecteur de prix, et son exclusion volontaire d'un prix barré) et 4 cas de
  non-régression (JSON-LD simple historique, Open Graph, repli Amazon, aucune donnée trouvée) — tous
  au vert. `npx tsc --noEmit` et `npx eslint lib/scrape-article.ts` propres.

### Hors périmètre pour cette passe — à reprendre dans Claude Code

- **Vérification empirique sur du vrai HTML brut, contre les vraies clés ScrapingAnt/Bright Data** :
  cette session n'a pas pu reproduire le `fetch()` serveur réel de l'app (bac à sable réseau
  restreint). Protocole prêt à relancer tel quel dans Claude Code, qui a le réseau et les clés :
  fetch direct (mêmes headers que `fetchDirect` dans `scrape-action.ts`) sur un échantillon d'URLs
  produit réelles couvrant plusieurs catégories du top 50 ci-dessus (au moins Décathlon et Jardiland
  en priorité, cités par l'utilisateur), HTML sauvegardé, puis `npx tsx` sur un petit script import­ant
  directement `parseArticleMetadata` (comme fait ici en synthétique) pour voir précisément ce qui
  est extrait — et calibrer/étendre `GENERIC_PRICE_SELECTORS` avec les vraies classes CSS observées
  si les couches actuelles ne suffisent toujours pas sur certains sites.
- **Signal `og:type` pour détecter une redirection vers une page de catégorie** (cas But.fr
  ci-dessus) : piste identifiée, pas implémentée — pourrait justifier de traiter le résultat comme
  moins fiable (ou de le signaler dans les logs `[scrape]`) quand `og:type` vaut autre chose que
  `product`/`og:product`, sans bloquer le remplissage manuel existant.
- **Pas de changement à l'ordre de priorité déjà en place ni au comportement Amazon/Bright Data** :
  ce chantier ajoute des couches après l'existant, ne remplace rien.

### Protocole empirique exécuté dans Claude Code (25 août 2026)

Protocole ci-dessus repris tel quel : vrai `fetch()` (mêmes headers que `fetchDirect`, et même chaîne
ScrapingAnt → repli direct que `scrapeArticleUrl`) sur 9 URLs produit réelles (sourcées par
recherche web, jamais devinées), HTML brut sauvegardé, puis `npx tsx` import­ant directement
`parseArticleMetadata` (jamais de réimplémentation) pour voir précisément ce qui est extrait.

**Résultat principal, qui contredit l'hypothèse de départ : aucune calibration de
`GENERIC_PRICE_SELECTORS` n'était justifiée par l'échantillon testé.** Sur les 9 sites :

- **Jardiland** (combo élagueuse/taille-haie, via ScrapingAnt — fetch direct bloqué en 403) : succès
  complet (titre, prix 199,00 €, image), extrait via la couche JSON-LD déjà existante (couche 1,
  pas une des couches ajoutées cette session).
- **Boulanger** (`/ref/1200248`, fetch direct) : succès complet, également via JSON-LD (couche 1).
- **Darty** (aspirateur laveur Roborock F25 Ultra, fetch direct) : succès complet (titre, prix
  579,99 €, image `image.darty.com`), extrait via la couche microdonnées `itemprop="price"` déjà
  existante (couche 3) — pas de JSON-LD Product ni d'Open Graph prix sur ce site, mais la couche
  microdonnées suffisait déjà.
- **Fnac** (liseuse Kindle, fetch direct, HTTP 200) : titre récupéré via le repli `<title>` (couche
  7, dernier recours) uniquement — **aucun prix, aucune image, nulle part dans le HTML servi**,
  vérifié par recherche exhaustive (`grep` sur JSON-LD, `og:price`, `__NEXT_DATA__`/`__NUXT__`,
  toute occurrence de "€" dans la page). Fnac rend visiblement le prix et l'image côté client après
  hydratation, pas dans le HTML servi au premier chargement — **aucun sélecteur CSS, aussi bien
  calibré soit-il, ne peut extraire une donnée absente du document**. Seule option technique :
  `browser=true` chez ScrapingAnt (rendu JS complet), déjà testé et retiré le 17 août 2026 pour
  latence inacceptable (9 à 25 s) — non reconductible sans repenser l'UX, voir la section dédiée
  plus haut. Limitation actuelle assumée, pas un bug de calibration.
- **Décathlon, Sephora** : bloqués par une page de vérification anti-bot avant même d'atteindre le
  parseur (Cloudflare "Just a moment…" pour Décathlon confirmé en 403 direct et 423 ScrapingAnt même
  après la nouvelle tentative automatique ; "Access Denied" générique pour Sephora, 403 direct et
  423 ScrapingAnt). Comportement de production déjà correct : `fetchDirect`/`fetchViaScrapingAnt`
  retournent `null` sur ces statuts, `parseArticleMetadata` n'est jamais appelée sur le HTML de
  challenge — le formulaire reste vide et modifiable à la main, aucune donnée inventée.
- **Maisons du Monde** : bloqué par un challenge DataDome (`captcha-delivery.com`), 403 direct et
  423 ScrapingAnt après nouvelle tentative — même comportement sûr que ci-dessus. Vérifié que le
  motif générique déjà présent dans le regex de diagnostic `looksLikeBotChallenge`
  (`scrape-action.ts`) — le mot "captcha" seul, sans ancrage de mot — matche déjà
  "captcha-delivery.com" en sous-chaîne : aucune extension du regex nécessaire.
- **Cdiscount** : URL produit renvoyant en réalité la page d'accueil (`og:url`/`og:title` =
  `cdiscount.com`/"Cdiscount.com", pas de JSON-LD Product) — même famille que le cas But.fr déjà
  documenté plus haut (signal `og:type` non-`product`), toujours hors périmètre de cette passe.
- **Zalando** : URL sourcée par recherche web en réalité expirée (vraie page "Not Found" HTTP 200
  côté Zalando) — non représentatif, aucune conclusion à en tirer. `parseArticleMetadata` s'est
  comporté correctement dessus (tout `null`, pas de faux positif sur "Not Found").

**Conclusion** : les couches ajoutées le 25 août 2026 (JSON-LD multi-nœuds/clés d'enveloppe, JSON de
framework embarqué `__NEXT_DATA__`/`__NUXT__`, sélecteur de prix visible générique) restent en place
par prudence pour de futurs sites non couverts par cet échantillon, mais aucune n'a été le facteur
déterminant sur les 9 sites réellement testés — chacun réussit ou échoue selon des couches plus
anciennes (JSON-LD, microdonnées) ou des causes non liées à un sélecteur CSS (blocage anti-bot,
rendu 100 % client, redirection vers une page hors produit). `GENERIC_PRICE_SELECTORS` reste donc
inchangée : `['[itemprop="price"]', "[data-price]", '[class*="price" i]:not([class*="old"
i]):not([class*="barre" i]):not([class*="strike" i])', '[data-testid*="price" i]']` — la calibrer
avec des classes devinées sans site réel qui en aurait eu besoin aurait été spéculatif, contraire à
la règle du projet de ne jamais inventer une valeur. `tsc`/`lint`/`build` vérifiés propres après
cette passe (aucun changement de code, uniquement cette documentation).

## Google Analytics 4, bandeau de consentement et Search Console (25 août 2026)

Décision de l'utilisateur, en marge du chantier "politique de confidentialité RGPD" ci-dessous (les
deux sont liés : le tracking n'existait pas encore, la politique doit maintenant en parler). Décisions
actées avec l'utilisateur, à ne pas redébattre :

- **Bandeau de consentement complet avant tout déclenchement du tracking** (pas de version "sans
  bandeau, en connaissance du risque") — cookies non essentiels, la CNIL exige un consentement
  préalable.
- **Rétention des données GA : 14 mois**, le défaut Google — paramètre du dashboard Google Analytics
  lui-même (à régler sur la propriété GA4, pas dans le code Kdovie).
- **Search Console déjà vérifié par enregistrement DNS TXT**, posé directement par l'utilisateur chez
  Hostinger (décision différente de la piste "balise meta" envisagée initialement dans ce fichier —
  DNS TXT fonctionne tout aussi bien et est déjà fait). **Aucune action côté code nécessaire pour
  Search Console** : la vérification DNS est indépendante de l'application, rien à ajouter dans
  `app/layout.tsx`.

### Précision du 25 août 2026 (après-coup) : Google Tag Manager, pas un tag GA4 direct

L'utilisateur a fourni un conteneur **Google Tag Manager** (`GTM-PT2M3BJZ`), pas un identifiant de
mesure GA4 (`G-XXXXXXXXXX`) directement — changement de nature, pas juste de valeur : GTM est un
conteneur qui charge lui-même les tags configurés dans son propre tableau de bord
(tagmanager.google.com), dont potentiellement un tag "Configuration GA4" pointant vers la propriété
GA4 — **cette configuration-là vit entièrement côté Google Tag Manager, pas dans le code Kdovie**.
Si ce n'est pas déjà fait, l'utilisateur doit vérifier/créer ce tag GA4 dans l'interface GTM ; hors
périmètre de ce que Claude Code peut faire (pas d'accès à ce compte Google).

- **Variable d'environnement** : `NEXT_PUBLIC_GTM_ID` = `GTM-PT2M3BJZ`, scope Vercel **Production
  uniquement** (garder Preview/dev sans GTM, cohérent avec la séparation déjà en place ailleurs dans
  le projet — pas de trafic de développement mélangé aux vraies données d'audience). Vide/absente ⇒
  rien ne se charge, pas d'erreur (même principe de repli silencieux que les autres clés).
- **Composant** : `<GoogleTagManager gtmId={...} />` de `@next/third-parties/google` dans
  `app/layout.tsx`, **plus le fallback `<noscript>`** ajouté à la main juste après l'ouverture de
  `<body>` (le composant `@next/third-parties` n'injecte que le `<script>`, jamais le
  `<noscript><iframe>` — à ajouter explicitement, sinon la mesure échoue pour les visiteurs sans
  JavaScript) :
  ```html
  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-PT2M3BJZ"
    height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
  ```
- **Consent Mode avec GTM** : le principe reste identique à un gtag.js classique (Google documente
  explicitement ce même mécanisme pour une intégration via GTM) — un petit script inline, chargé
  **avant** le conteneur GTM lui-même (`next/script` avec `strategy="beforeInteractive"`, placé avant
  le `<GoogleTagManager>`), définit le shim `gtag()` qui pousse dans `window.dataLayer` et pose l'état
  par défaut refusé :
  ```js
  window.dataLayer = window.dataLayer || [];
  function gtag(){ dataLayer.push(arguments); }
  gtag('consent', 'default', { analytics_storage: 'denied' });
  ```
  GTM lit ce même `dataLayer` au chargement — aucune dépendance à gtag.js chargé séparément.
- Le bandeau de consentement (`components/ui/BandeauCookies.tsx`, nouveau composant client) reste
  autrement inchangé par rapport à la spec initiale ci-dessous : affiché tant qu'aucun choix n'est
  enregistré, style Kdovie (fond crème, bouton corail, coins arrondis, traitement "feuille" mobile
  cohérent avec les modales existantes), deux actions égales "Accepter"/"Refuser" (pas de case
  précochée, pas d'asymétrie visuelle — exigence CNIL). Choix stocké en `localStorage`
  (`kdovie_consentement_analytics`, `"accepte"`/`"refuse"`) — sur "Accepter", appelle le même shim
  `gtag('consent', 'update', { analytics_storage: 'granted' })`.
- **Reconsentement possible à tout moment** : un lien "Gérer les cookies" dans le pied de page
  (`LiensLegaux`) rouvre le bandeau/panneau de préférences — exigence légale (retirer son
  consentement doit être aussi simple que le donner).
- **Recommandation pour l'utilisateur, côté GTM (pas du code)** : sur le tag GA4 configuré dans
  Google Tag Manager, activer les "vérifications de consentement supplémentaires" sur
  `analytics_storage` — filet de sécurité redondant avec le blocage côté code, recommandé par Google
  pour une intégration Consent Mode robuste.
- **Aucun changement ailleurs** : pas de tracking custom, pas d'e-commerce tracking GA4 avancé
  (achats/cotisations) pour cette première passe — juste la mesure d'audience de base. À étendre
  plus tard si l'utilisateur le souhaite, pas anticipé maintenant.

**Statut : implémenté et testé dans la mesure du possible (29 août 2026).**

- `app/layout.tsx` : conteneur GTM (`@next/third-parties`, nouvelle dépendance) rendu uniquement si
  `NEXT_PUBLIC_GTM_ID` est définie — absente en local (`.env.local`), à poser sur Vercel en scope
  **Production uniquement**. Script inline Consent Mode (`strategy="beforeInteractive"`, valeur
  exacte du snippet du cadrage) posé avant `<GoogleTagManager>`, `<noscript><iframe>` juste après
  l'ouverture de `<body>`.
- `lib/consent.ts` : clé `kdovie_consentement_analytics` (`localStorage`), shim `gtag()` (typé sur
  `Window`), et l'événement DOM `kdovie:ouvrir-preferences-cookies` qui permet à `LiensLegaux`
  (pied de page, plusieurs pages) de rouvrir `BandeauCookies` (monté une fois dans le layout racine)
  sans état React partagé entre les deux.
- `components/ui/BandeauCookies.tsx` : bandeau non bloquant ancré en bas d'écran (pas de fond
  assombri façon modale — un choix de cookies n'a pas besoin de bloquer la page), deux boutons
  "Refuser"/"Accepter" **strictement identiques** (même fond blanc, même bordure, même poids) pour
  respecter l'exigence CNIL de symétrie visuelle — ni case précochée, ni bouton mis en avant. Lien
  "En savoir plus" vers `/politique-de-confidentialite`.
- `components/layout/LiensLegaux.tsx` passé en composant client (`"use client"`) pour porter le lien
  "Confidentialité" et le bouton "Gérer les cookies" — propagés automatiquement à toutes les pages
  qui utilisent déjà ce composant partagé. Le lien mort `<a href="#">Confidentialité</a>` propre à
  `AccueilClient.tsx` (distinct de `LiensLegaux`, voir "Backlog produit : pages 'À propos', 'Aide'")
  est retiré : cette page affichait déjà `<LiensLegaux>` juste à côté, la nouvelle entrée y suffit
  sans doublon.
- **Piège rencontré** : le premier jet lisait `localStorage` directement dans le corps du
  `useEffect` de `BandeauCookies` (`setVisible(...)` synchrone en tête d'effet) — déclenchait
  `react-hooks/set-state-in-effect`, même règle déjà rencontrée sur `StatutLien.tsx`/
  `RechercheVille.tsx`. Corrigé en différant cette lecture dans un `setTimeout(0)` plutôt qu'un appel
  direct — délai imperceptible, satisfait la règle sans changer le comportement.
- **Testé réellement** (Playwright, page de prévisualisation supprimée ensuite) : bandeau affiché à
  la première visite, les deux boutons rendus avec un style rigoureusement identique ; clic sur
  "Accepter" → bandeau fermé, `localStorage.kdovie_consentement_analytics = "accepte"` confirmé par
  lecture directe ; rechargement de page → bandeau absent (choix respecté) ; "Gérer les cookies" en
  pied de page → rouvre le bandeau par-dessus le contenu existant. `tsc`/`lint`/`build` propres.
- **Non testé** : le chargement réel du conteneur GTM lui-même (nécessite `NEXT_PUBLIC_GTM_ID` posée
  sur Vercel, absente de cet environnement local) — la condition d'affichage (`GTM_ID &&`) est
  vérifiée correcte à la lecture, mais le vrai tag `GTM-PT2M3BJZ` n'a pas été exercé en conditions
  réelles. Le tag GA4 à configurer dans l'interface Google Tag Manager (hors de ce que Claude Code
  peut faire) reste à vérifier par l'utilisateur.
- **Reformulation du texte (31 août 2026, `commit 1d4b8b5`)** : texte du bandeau retouché sur retour
  d'usage, contenu exact non re-détaillé ici — voir `components/ui/BandeauCookies.tsx` directement,
  le comportement (symétrie des boutons, stockage, réouverture) est inchangé.

### Bug confirmé (18 septembre 2026) : la balise GA4 ne se déclenche jamais, même après acceptation

Diagnostiqué avec l'utilisateur en conditions réelles via l'Aperçu GTM (Tag Assistant), pas une
supposition — plusieurs rechargements de page testés, y compris avec le consentement déjà stocké en
`localStorage` d'un accès précédent :

- Sur **chaque** chargement de page, l'événement `gtm.init` (déclencheur "Initialization - All
  Pages" de la balise `Google Analytics - Configuration GA4`) survient **avant** l'événement "Mise à
  jour du consentement" (`gtag('consent','update', ...)`) — vérifié dans l'ordre des événements de
  l'Aperçu GTM (`Initialisation` toujours numérotée avant `Mise à jour du consentement`, sur
  plusieurs sessions de page différentes, y compris après un rechargement où le consentement était
  déjà accordé lors d'un accès précédent).
- Cause : `gtm.js` se charge et exécute `gtm.init` très tôt (petit script, quasi synchrone). La
  logique qui relit `localStorage` et rappelle `gtag('consent','update', ...)` vit dans
  `BandeauCookies.tsx` (composant client React), qui ne s'exécute qu'après hydratation — et via un
  `setTimeout(0)` délibéré (ajouté le 29 août pour éviter la règle ESLint
  `react-hooks/set-state-in-effect`, voir plus haut). Ce délai, même minime, suffit à arriver
  systématiquement après `gtm.init`.
- **Confirmé par la documentation officielle Google (support.google.com/tagmanager/answer/10718549)** :
  une balise gérée par le consentement ne se redéclenche **jamais automatiquement** si le
  consentement était refusé au moment précis où son déclencheur s'est activé — aucun mécanisme de
  nouvelle tentative. Donc ce n'est pas un problème de timing "presque bon" qui se corrigerait tout
  seul avec un peu plus de délai côté serveur/CDN : tant que l'ordre reste `gtm.init` → mise à jour
  du consentement, la balise ne se déclenchera **jamais**, pour aucun visiteur, même revenant, même
  après avoir déjà accepté par le passé.

**Correctif à implémenter** : déplacer la lecture de `localStorage` (clé
`kdovie_consentement_analytics`) **hors de React**, dans le script inline synchrone déjà posé dans
`app/layout.tsx` (`strategy="beforeInteractive"`, celui qui pose aujourd'hui
`gtag('consent','default', { analytics_storage: 'denied' })` sans condition) — le faire lire la
valeur stockée et poser directement `granted` si elle vaut déjà `"accepte"`, avant même que `gtm.js`
ne se charge. Ça élimine la course pour un visiteur qui revient avec un choix déjà enregistré (le cas
qui doit représenter l'essentiel du trafic récurrent). Pour un tout premier visiteur (rien en
`localStorage`), le comportement reste inchangé et correct : la toute première page vue avant son
clic sur "Accepter" ne sera jamais comptée (normal, voulu), mais toute page suivante après son clic
doit fonctionner puisque le choix est alors déjà stocké au prochain chargement.

`components/ui/BandeauCookies.tsx` (la logique de clic "Accepter"/"Refuser" côté React, le
`setTimeout(0)` pour la lecture d'affichage du bandeau lui-même) n'a pas besoin de changer — seul le
script inline de `app/layout.tsx` doit être étendu pour lire `localStorage` de façon synchrone avant
le chargement de GTM. **Pas encore implémenté** — à faire dans Claude Code.

**Statut : corrigé et testé (18 septembre 2026).** Exactement le correctif ci-dessus, rien de plus :

- `app/layout.tsx` importe `CONSENT_STORAGE_KEY` (`lib/consent.ts`) et l'interpole dans le script
  inline `beforeInteractive` — celui-ci lit désormais `window.localStorage.getItem(...)` de façon
  synchrone (dans un `try/catch`, un blocage du stockage — navigation privée, extension — ne doit
  jamais faire planter le script) et pose `analytics_storage: 'granted'` d'entrée si la valeur vaut
  déjà `"accepte"`, sinon `'denied'` comme avant. `components/ui/BandeauCookies.tsx` strictement
  inchangé, comme anticipé.
- **Testé réellement** (Playwright, `NEXT_PUBLIC_GTM_ID` temporairement surchargée en variable
  d'environnement pour le serveur de dev — `.env.local` non modifié, la clé y reste vide comme
  prévu pour le développement local) : inspection directe de `window.dataLayer` juste après
  chargement, **avant** toute tentative de chargement de `gtm.js` — (1) `localStorage` déjà à
  `"accepte"` (rechargement simulant un visiteur revenant) → premier `consent default` déjà
  `granted`, corrige exactement la course diagnostiquée le 18 septembre ; (2) rien en
  `localStorage` (premier visiteur) → reste `denied`, comportement inchangé ; (3) `"refuse"` déjà
  enregistré → reste `denied`. Les trois scénarios passent. `tsc`/`lint`/`build` propres.

**Confirmé en production par l'utilisateur le 18 septembre 2026**, via l'Aperçu GTM directement sur
`kdovie.com` : sur un rechargement avec un consentement déjà stocké, l'événement "Initialisation"
affiche `analytics_storage` déjà `Accordé` en **"Par défaut sur la page"** (donc avant le chargement
de `gtm.js`) — capture d'écran à l'appui. La balise GA4 se déclenche désormais normalement, données
visibles en temps réel dans GA4. Bug définitivement clos.

## Politique de confidentialité RGPD (25 août 2026)

Chantier identifié comme le plus urgent des points juridiques en suspens (voir la checklist de mise
en production) : contrairement à l'objet social/RC Pro/CGV (des risques *business* que l'utilisateur
peut choisir d'assumer temporairement), une politique de confidentialité est une obligation légale
inconditionnelle dès qu'un site traite des données personnelles (RGPD art. 13/14) — pas liée au
volume de transactions ni au statut de la société.

### Constat factuel, vérifié dans le code (pas une supposition) avant rédaction

- **Aucun outil d'analytics/tracking tiers avant ce chantier** — confirmé par lecture de
  `package.json` et `app/layout.tsx` : ni Google Analytics, ni Meta Pixel, ni Sentry, ni Vercel
  Analytics. Change avec l'ajout de GA4 ci-dessus, à refléter dans le texte.
- **Exactement deux cookies posés par le code applicatif** avant ce chantier : `kdovie_acces`
  (`proxy.ts`, contournement de la page de maintenance, httpOnly, 30 jours) et les cookies de
  session Supabase Auth (`@supabase/ssr`, organisateurs connectés uniquement, jamais les invités).
  Les composants Stripe Connect embarqués (`/compte/profil`, onboarding organisateur) peuvent poser
  leurs propres cookies Stripe le temps de l'onboarding, en iframe sur kdovie.com.
- **Aucune donnée sur un mineur/bébé stockée** : le type de liste "naissance" est une simple valeur
  d'énumération sur `events.type`, aucune colonne ne capture le nom/la date de naissance d'un enfant
  nulle part dans le schéma.
- **Sous-traitants identifiés** : Stripe (paiement), Resend (email transactionnel), Supabase
  (hébergement base de données + auth), Vercel (hébergement application), ScrapingAnt et Bright Data
  (scraping de métadonnées produit — reçoivent uniquement l'URL du produit à scraper, jamais de
  donnée personnelle d'un utilisateur Kdovie), et désormais Google (Analytics + Search Console).
- **Transferts hors UE** : Stripe, Supabase, Vercel, Resend et Google sont tous des sociétés
  américaines. Chacun encadre ses transferts par les clauses contractuelles types de la Commission
  européenne (décision 2021/914) et/ou une certification au cadre EU-US Data Privacy Framework,
  selon le sous-traitant — mécanisme standard de l'article 46 RGPD, rien d'exotique ni de spécifique
  à Kdovie.

### Décisions actées avec l'utilisateur

- **Données invités (nom/email, réservation ou cotisation)** : conservées **12 mois après
  l'événement**, puis à purger. Pas encore automatisé (voir "Backlog technique" ci-dessous) — la
  politique promet cette durée, l'automatisation reste à construire.
- **Comptes organisateurs inactifs et listes supprimées (`deleted_at`)** : conservés **3 ans**
  d'inactivité, puis à purger/anonymiser. Même remarque : pas encore automatisé.
- **Demandes d'accès/rectification/effacement** : traitées **sous 1 mois** (délai légal), à la main
  par l'utilisateur via le script `cleanup-organizer.mjs` existant (ou son évolution) — pas de
  bouton self-service pour l'instant, ce qui est légal tant que le délai est tenu. Canal :
  `contact@kdovie.com`.
- **DPO** : non désigné — l'activité de Prowebia ne relève pas des cas où un DPO est obligatoire
  (traitement à grande échelle de données sensibles ou suivi systématique à grande échelle).
  Questions RGPD adressées directement à `contact@kdovie.com`.

### Backlog technique : automatiser le nettoyage des comptes/données expirées

Rien n'existe aujourd'hui pour repérer automatiquement "un compte inactif depuis 3 ans" (pas de
colonne exploitée côté app pour la dernière connexion — l'info existe côté `auth.users` via l'API
admin Supabase, mais rien ne l'exploite) ni pour purger à échéance les données invités (12 mois) ou
les comptes/listes (3 ans). À concevoir plus tard, hors périmètre de cette tâche : probablement une
tâche planifiée (cron Vercel) qui identifie les lignes concernées et anonymise plutôt que supprime
en dur pour les `contributions` liées à un paiement réel (cohérent avec le choix déjà fait de
soft-delete pour les listes, pour la traçabilité comptable). Pas bloquant pour publier la politique
elle-même (elle promet une durée, pas encore un mécanisme automatique — l'utilisateur s'est engagé à
la traiter manuellement en attendant), mais à ne pas oublier : une politique qui promet une durée
jamais appliquée devient elle-même un manquement RGPD.

### Premier jet du texte (à poser sur une nouvelle page `/politique-de-confidentialite`)

Même patron que les autres pages légales : composant partagé `PageLegale`
(`components/layout/PageLegale.tsx`), lien ajouté dans `LiensLegaux` (`components/layout/LiensLegaux.tsx`)
aux côtés de mentions légales/CGU/CGV/aide/contact/recherche déjà présents dans les pieds de page.

---

**Politique de confidentialité**

*Dernière mise à jour : [date de publication]*

**1. Qui est responsable de vos données ?**

Prowebia, SASU au capital de 500 €, SIREN 992 497 891, RCS Amiens, siège social 15 Rue du Bois 80540
Clairy-Saulchoix, est responsable du traitement des données collectées sur kdovie.com. Pour toute
question, contactez `contact@kdovie.com`. Nous n'avons pas désigné de délégué à la protection des
données (DPO) — nos activités n'entrent pas dans les cas où cette désignation est obligatoire ;
adressez-nous directement vos questions.

**2. Quelles données collectons-nous, et pourquoi ?**

*Si vous êtes organisateur (vous créez un compte)* : votre email (connexion par lien magique, sans
mot de passe), votre prénom et nom (affichés sur vos listes et, si vous l'activez, dans la recherche
publique), votre code postal et ville (uniquement si vous activez la recherche publique). Base
légale : exécution du contrat qui nous lie (vous fournir le service Kdovie) pour l'email/prénom/nom,
consentement explicite pour la recherche publique (case à cocher séparée, désactivée par défaut).

*Si vous êtes invité (vous réservez ou cotisez sur une liste, sans compte)* : votre nom et email,
tous deux facultatifs. Base légale : exécution du contrat (vous permettre de réserver/cotiser) et,
si vous renseignez votre email, notre intérêt légitime à vous envoyer une confirmation et à vous
permettre d'annuler votre réservation.

*Si vous cotisez financièrement* : vos coordonnées bancaires sont saisies directement sur les pages
sécurisées de Stripe, notre prestataire de paiement — nous ne les voyons ni ne les stockons jamais.
Nous recevons uniquement la confirmation que le paiement a réussi et son montant.

*Navigation* : si vous acceptez notre bandeau de cookies, nous utilisons Google Analytics pour
mesurer la fréquentation du site (pages consultées, provenance, appareil) — jamais pour vous
identifier personnellement. Voir la section 5.

**3. Combien de temps conservons-nous vos données ?**

- Vos coordonnées d'invité (nom, email) : 12 mois après la date de l'événement concerné.
- Votre compte organisateur, si vous ne vous reconnectez plus : 3 ans après votre dernière
  connexion, puis suppression ou anonymisation.
- Vos données de navigation (Google Analytics), si vous les avez acceptées : 14 mois.
- Les données liées à un paiement réel (montants, dates) peuvent être conservées plus longtemps
  lorsque la loi nous y oblige (obligations comptables et fiscales).

**4. À qui transmettons-nous vos données ?**

Uniquement aux prestataires qui nous aident à faire fonctionner Kdovie, jamais à des tiers à des
fins commerciales : Stripe (paiement), Resend (emails), Supabase (hébergement de la base de
données), Vercel (hébergement du site), ScrapingAnt et Bright Data (récupération des informations
d'un produit à partir d'un lien que vous collez — ils ne reçoivent que ce lien, jamais vos données
personnelles), et si vous acceptez les cookies, Google (Analytics et Search Console). Certains de
ces prestataires sont basés aux États-Unis ; leurs transferts de données sont encadrés par les
clauses contractuelles types de la Commission européenne et/ou une certification au cadre européen
de protection des données (Data Privacy Framework).

**5. Les cookies utilisés sur Kdovie**

- Un cookie technique qui garde votre session de connexion active (si vous êtes organisateur) —
  strictement nécessaire, pas de consentement requis.
- Si vous acceptez notre bandeau, des cookies Google Analytics pour mesurer l'audience du site — vous
  pouvez revenir sur ce choix à tout moment via le lien "Gérer les cookies" en pied de page.

**6. Vos droits**

Vous pouvez nous demander d'accéder à vos données, de les rectifier, de les effacer, d'en limiter
l'usage, ou d'en récupérer une copie, en écrivant à `contact@kdovie.com`. Nous répondons sous 1 mois.
Vous pouvez aussi déposer une réclamation auprès de la CNIL (cnil.fr) si vous estimez que vos droits
ne sont pas respectés.

**7. Sécurité**

Nous prenons des mesures raisonnables pour protéger vos données (chiffrement des connexions,
accès restreint à notre base de données, aucun stockage de coordonnées bancaires). Aucun système
n'est infaillible ; en cas d'incident affectant vos données, nous vous en informerons conformément
à nos obligations légales.

---

**Statut : premier jet écrit, pas encore mis en page ni publié.** Contenu à ajuster librement à
l'implémentation (ton, formulations) sans revenir sur les décisions de fond (durées, sous-traitants,
délai de traitement) actées ci-dessus. La date "[date de publication]" à remplacer par la date
réelle de mise en ligne.

**Statut (29 août 2026) : mis en page et publié.** Nouvelle page `/politique-de-confidentialite`
(`app/politique-de-confidentialite/page.tsx`), même patron que les autres pages légales (`PageLegale`,
en-tête connecté via `NavConnecte`) — texte repris tel quel du premier jet ci-dessus, date remplacée
par la date réelle de publication (29 août 2026). Lien ajouté dans `LiensLegaux` (voir section GA4/GTM
ci-dessus, les deux chantiers ont été implémentés dans le même mouvement). Le placeholder
"en cours de rédaction" sur `/mentions-legales` (section "Données personnelles") est remplacé par un
vrai lien vers cette page. `tsc`/`lint`/`build` propres, rendu vérifié par capture d'écran.

## Redirection automatique vers /compte pour un organisateur connecté (31 août 2026)

Décision de l'utilisateur : aujourd'hui, un organisateur connecté qui visite `/` (la page d'accueil
marketing) continue de voir le contenu marketing complet, avec uniquement l'en-tête qui change
(`NavConnecte` au lieu des boutons "Se connecter"/"Créer ma liste" — voir "En-tête unifié pour les
organisateurs connectés" plus haut, 19 août 2026, qui reste valable pour toutes les autres pages).
Nouveau comportement demandé, uniquement sur `/` : un organisateur déjà connecté qui atterrit sur
`/` doit être redirigé automatiquement vers `/compte`, son tableau de bord — il ne doit plus voir le
contenu marketing tant qu'il est connecté. Conséquence assumée explicitement par l'utilisateur : pour
revoir la vraie page d'accueil marketing, il faut se déconnecter au préalable (pas de contournement à
prévoir, ex. pas de paramètre `?accueil=1` pour forcer l'affichage marketing en étant connecté — non
demandé, ne pas anticiper).

- **Fichier concerné : `app/page.tsx`** (Server Component, lit déjà `supabase.auth.getUser()` en
  tête de fonction pour calculer `estConnecte`/`pseudo` transmis à `AccueilClient`). Ajouter un
  `redirect("/compte")` (import `next/navigation`) juste après avoir obtenu `user`, si `user` est
  non nul — avant tout calcul de `pseudo` ou rendu de `AccueilClient` (inutile de faire la requête
  `profiles` si on redirige de toute façon).
- **Ne touche à rien d'autre** : le comportement actuel de `/` pour un visiteur non connecté reste
  strictement inchangé (page marketing complète). Les autres pages qui utilisent déjà `NavConnecte`
  (pages sobres, `/connexion`, tout `/compte/*`, `/liste/[slug]` si l'organisateur consulte sa propre
  liste) ne sont pas concernées par ce chantier — seule la racine `/` change de comportement.
- **Pas de nouvelle notion de "page d'accueil pour connecté"** : `/compte` reste la même page
  qu'aujourd'hui (tableau de bord organisateur déjà existant), rien à créer, juste une redirection
  qui pointe dessus.

**Statut : implémenté et testé dans la mesure du possible (31 août 2026).** `app/page.tsx` :
`redirect("/compte")` posé juste après `supabase.auth.getUser()`, avant tout calcul de
pseudo/profil — le reste de la fonction (requête `profiles`, rendu `AccueilClient`) n'est donc
atteint que pour un visiteur non connecté, `estConnecte`/`pseudo` simplifiés en constantes
(`false`/`null`) puisque c'est le seul cas restant. `tsc`/`lint`/`build` propres. Testé réellement
pour le visiteur non connecté (serveur de dev, `curl` confirmant le contenu marketing complet
toujours servi normalement) — **pas testé** pour le cas connecté : nécessiterait une session
organisateur authentifiée, indisponible dans cet environnement ; le code reprend exactement le
même schéma `redirect()` déjà éprouvé partout ailleurs dans le produit (`/compte/*`,
`/connexion`...), risque de régression jugé faible.

## Uniformisation du pied de page + déplacement de la recherche vers l'en-tête (31 août 2026)

Décision de l'utilisateur, en prolongement direct de la vérification du bouton "Gérer les cookies"
ci-dessus (confirmé obligatoire par la CNIL, donc à garder partout) : le pied de page diverge
aujourd'hui légèrement d'une page à l'autre (ordre des liens, présence ou non de "Retrouver une
liste"/"Retour à l'accueil"/"Déconnexion" selon la page). À uniformiser sur **tout le site**, dans
cet ordre exact, sans rien d'autre :

```
© 2026 kdovie · Aide · Contact · Mentions légales · CGU · CGV · Confidentialité · Cookies
```

- **"Cookies" remplace le libellé "Gérer les cookies"** dans `LiensLegaux`
  (`components/layout/LiensLegaux.tsx`) — même bouton, même comportement (rouvre `BandeauCookies`
  via `ouvrirPreferencesCookies`), juste un texte plus court pour coller à la liste ci-dessus.
- **Retiré de tous les pieds de page, sans exception** : le lien "Retrouver une liste" (`/recherche`)
  et le lien "Retour à l'accueil" (`/`). Décision révisée le 31 août : une première version gardait
  "Retrouver une liste" en pied de page pour les seuls visiteurs non connectés (pour ne pas leur
  couper l'accès à `/recherche` sur les pages sans nav publique) — **remplacée** par la solution
  ci-dessous ("Nav publique pour les visiteurs anonymes"), qui couvre ce même besoin autrement. Ne
  pas réintroduire cette exception conditionnelle dans le pied de page.
- **Retiré aussi du pied de page de `/compte`** : le bouton `DeconnexionButton`
  (`app/compte/page.tsx`) — décision confirmée après une première hésitation de l'utilisateur (a
  d'abord dit le garder, puis s'est ravisé). La déconnexion reste accessible via `/compte/profil`
  ("Mon compte"), qui a toujours son propre `DeconnexionButton` — ce n'était qu'un raccourci en
  double, pas la seule porte de sortie.
- **Fichiers concernés** (grep réel du 31 août 2026, à revérifier avant d'implémenter au cas où
  d'autres pages auraient été ajoutées entretemps) : `components/layout/PageLegale.tsx` (ossature
  partagée par `/mentions-legales`, `/cgu`, `/cgv`, `/aide`, `/contact`, `/recherche`),
  `components/accueil/AccueilClient.tsx`, `app/compte/page.tsx`,
  `app/liste/[slug]/page.tsx`, `app/liste/[slug]/not-found.tsx`,
  `app/liste/[slug]/annuler/[reservationId]/page.tsx`, `app/connexion/page.tsx`,
  `app/compte/profil/page.tsx`, `app/compte/evenements/nouveau/page.tsx`,
  `app/compte/evenements/[slug]/page.tsx`, `app/auth/confirmer/page.tsx`. Tous partagent déjà la
  même structure de balisage (`<footer>` > `<div>` avec `© 2026 kdovie` + `<nav>` de liens) sauf
  `AccueilClient.tsx`, dont le footer a son propre habillage visuel (logo + nom à gauche, copyright à
  droite) — **ne pas toucher à cet habillage visuel spécifique à l'accueil**, seulement retirer
  "Retrouver une liste" de son `<nav>`, le reste de sa mise en page reste comme aujourd'hui.
- **Occasion d'un petit refactor, pas obligatoire mais logique vu la duplication déjà visible** :
  les 10 fichiers hors `AccueilClient.tsx` répètent aujourd'hui un bloc `<footer>` quasi identique
  (`© 2026 kdovie` + `Aide` + `Contact` + `LiensLegaux`). Un composant partagé (ex.
  `components/layout/PiedDePage.tsx`) qui rend ce bloc une seule fois, réutilisé partout, éviterait
  de futures divergences comme celle qu'on corrige aujourd'hui — laissé à l'appréciation de
  l'implémentation, pas une exigence stricte de l'utilisateur.

### Recherche déplacée dans l'en-tête connecté

**Supersède partiellement la décision du 25 août** ("Recherche publique d'organisateurs" plus haut :
*"Emplacement du lien vers `/recherche` : pied de page + page d'accueil uniquement — pas un
troisième lien dans `NavConnecte`, qui reste à exactement deux éléments"*) — ce n'est plus vrai à
partir d'aujourd'hui, ne pas revenir à l'ancienne règle :

- **`components/layout/NavConnecte.tsx`** gagne un troisième lien, **"Chercher une liste"**, placé
  **à gauche de "Mes listes"** (donc premier élément, avant "Mes listes" et "Mon compte") → `/recherche`.
  Même traitement que "Mes listes" (texte simple, pas un bouton plein corail) : même classes
  Tailwind, et `<StatutLien />` (variante par défaut, pas `variant="dark"`) pour l'indicateur de
  navigation, cohérent avec le reste de `NavConnecte`.
- Toujours rendu `null` en entier si `estConnecte` est faux, comme aujourd'hui — ce lien
  n'apparaît que pour un organisateur connecté, exactement comme "Mes listes"/"Mon compte". Pour un
  visiteur non connecté, `/recherche` est désormais accessible via la nouvelle nav publique
  ci-dessous, plus du tout via le pied de page (retiré partout, voir plus haut).

### Nav publique pour les visiteurs anonymes (symétrique à `NavConnecte`)

Nouvelle demande du même échange : sur la page d'accueil non connectée, l'en-tête a aujourd'hui
(`components/accueil/AccueilClient.tsx`, ~lignes 243-275) une nav à 5 liens ("Comment ça marche" →
`#comment`, "Occasions" → `#evenements`, "Cagnotte" → `#cagnotte`, "Questions" → `#questions`,
"Retrouver une liste" → `/recherche`) puis deux actions à droite ("Se connecter", lien texte simple,
et "Créer ma liste", bouton plein corail). Deux changements, à traiter ensemble :

1. **Retirer le bouton "Créer ma liste" de cet en-tête** (uniquement celui de l'en-tête — ne pas
   toucher aux autres call-to-action "Créer ma liste"/"Créer ma première liste" plus bas sur la page
   d'accueil, ex. section hero, cartes de fin de page : ceux-là restent inchangés, hors périmètre de
   cette demande).
2. **"Se connecter" devient le bouton plein corail** (`rounded-2xl bg-corail ... text-creme`, le
   style aujourd'hui utilisé par "Créer ma liste") à la place de son style actuel en simple lien
   texte — devient donc la seule action mise en avant dans l'en-tête pour un visiteur non connecté.
3. **Cette même nav (les 4 liens d'ancrage + "Retrouver une liste" + le bouton "Se connecter" en
   corail) doit apparaître, à l'identique, sur toutes les pages consultées par un visiteur non
   connecté** — pas seulement l'accueil. Nouveau composant partagé à créer, ex.
   `components/layout/NavAnonyme.tsx`, symétrique à `NavConnecte.tsx` (rendu uniquement si
   `!estConnecte`, sinon `null` — sur une page où l'organisateur est connecté c'est `NavConnecte` qui
   s'affiche, jamais les deux en même temps, même logique déjà en place partout dans le produit).
   - **Les 4 liens d'ancrage utilisent un chemin absolu vers l'accueil avec l'ancre**, ex.
     `/#comment`, `/#evenements`, `/#cagnotte`, `/#questions` — pas juste `#comment` (qui ne
     fonctionnerait que si on est déjà sur `/`). Depuis une autre page, ce lien doit d'abord naviguer
     vers l'accueil puis faire défiler jusqu'à la section ; depuis l'accueil elle-même, ce chemin
     absolu continue de fonctionner comme un simple ancrage sur place.
   - Pages concernées, celles qui aujourd'hui n'affichent que le logo pour un visiteur non connecté
     (à revérifier à l'implémentation) : `components/layout/PageLegale.tsx` (donc
     `/mentions-legales`, `/cgu`, `/cgv`, `/aide`, `/contact`, `/recherche`), `app/connexion/page.tsx`,
     `app/liste/[slug]/page.tsx` (sauf pour l'organisateur propriétaire connecté, cas déjà géré par
     `NavConnecte`), `app/liste/[slug]/not-found.tsx`,
     `app/liste/[slug]/annuler/[reservationId]/page.tsx`, `app/auth/confirmer/page.tsx`. Les pages
     `/compte/*` ne sont jamais concernées (toujours réservées aux connectés).
   - `components/accueil/AccueilClient.tsx` elle-même : soit continue d'avoir sa propre nav en dur
     (déjà là, il suffit d'appliquer les deux changements ci-dessus dessus), soit bascule sur le
     nouveau composant partagé si c'est plus simple à maintenir — les deux options sont acceptables,
     à trancher à l'implémentation, du moment que le rendu final est identique aux autres pages.

**Statut : implémenté et testé dans la mesure du possible (31 août 2026).**

- `components/layout/PiedDePage.tsx` (nouveau) : pied de page uniformisé, réutilisé sur les 10
  fichiers listés ci-dessus (dont `PageLegale.tsx`) — plus aucun `<footer>` dupliqué à la main hors
  de `AccueilClient.tsx`, qui garde son habillage visuel propre (seul le lien "Retrouver une liste"
  y a été retiré, comme prévu).
- `components/layout/NavAnonyme.tsx` (nouveau), symétrique à `NavConnecte.tsx` — posé sur toutes
  les pages listées ci-dessus. `AccueilClient.tsx` bascule sur ce composant partagé plutôt que de
  garder sa nav en dur (option choisie parmi les deux acceptables) : la nav de l'accueil et celle
  des autres pages sont désormais une seule et même source, plus de risque de divergence future. Au
  passage, `StatutLien` est devenu un import mort dans `AccueilClient.tsx` (il n'était posé que sur
  le bouton d'en-tête "Créer ma liste", désormais retiré) — supprimé.
- `NavConnecte.tsx` : "Chercher une liste" ajouté en premier lien (→ `/recherche`), même traitement
  que "Mes listes".
- `LiensLegaux.tsx` : "Gérer les cookies" → "Cookies".
- Les pages qui n'avaient jusqu'ici ni vérification de session ni en-tête de nav
  (`app/liste/[slug]/not-found.tsx`, `app/liste/[slug]/annuler/[reservationId]/page.tsx`,
  `app/auth/confirmer/page.tsx`) ont gagné le bloc `supabase.auth.getUser()` + `NavConnecte`/
  `NavAnonyme` déjà standard ailleurs dans le produit, pour pouvoir afficher la bonne nav.
- **Testé réellement** (page de prévisualisation temporaire + Playwright, supprimée ensuite) :
  capture d'écran avant/après sur une page connectée reconstituée (`/compte`, ancien en-tête à 2
  liens + ancien pied de page avec "Se déconnecter" vs nouveau en-tête à 3 liens + `PiedDePage`) et
  une page non connectée reconstituée (page "sobre", logo seul avant vs nouvelle nav complète +
  bouton "Se connecter" corail après) — conforme au cadrage sur les deux. Vérifié aussi en conditions
  réelles sur `/` (bouton "Créer ma liste" bien retiré de l'en-tête, "Se connecter" bien en corail)
  et `/mentions-legales` (nav anonyme complète désormais visible, pied de page dans l'ordre exact
  demandé). `tsc`/`lint`/`build` propres.
- **Non testé en conditions réelles** : le rendu connecté d'une vraie page comme `/compte` avec une
  session organisateur authentique (indisponible dans cet environnement) — la reconstitution
  avant/après ci-dessus utilise les vrais composants `NavConnecte`/`PiedDePage` avec des props
  simulées, pas une session réelle.

## Glisser-déposer pour réordonner les cadeaux (1er septembre 2026)

Demande de l'utilisateur : rendre les cadeaux d'une liste déplaçables par glisser-déposer
depuis la page de gestion (`/compte/evenements/[slug]`). Décisions tranchées avec lui avant
l'implémentation, à ne pas redébattre :

- **L'ordre manuel s'applique partout, invités compris** — pas seulement la page de gestion.
  L'ordre choisi par l'organisateur est aussi celui vu sur la page publique `/liste/[slug]`
  (desktop + mobile).
- **L'ordre manuel prime sur tout** : plus de tri automatique par statut. Un cadeau réservé
  ou une cagnotte finalisée reste là où l'organisateur l'a placé. Le fond atténué
  « déjà réglé » (`estAttenue`) demeure comme **repère visuel uniquement**, il ne pilote
  plus l'ordre.
- **L'étoile ★ « mettre en avant » est supprimée** : le glisser-déposer la remplace
  (mettre en avant = glisser en haut). `is_priority` reste en base (colonne + migration
  0011 intactes) mais n'est plus jamais lue par l'app — dépréciée, pas de migration
  destructive.

**Implémentation :**

- **Migration `0022_gift_items_position.sql`** (appliquée dev + prod le 1er septembre 2026) :
  colonne `gift_items.position` (integer, not null,
  défaut 0), remplie initialement d'après l'ordre d'affichage d'alors (prioritaires non
  terminés, puis groupes de statut, puis `created_at desc`) pour ne rien bousculer. Index
  `(event_id, position)`. **Pas ajoutée au trigger `protect_gift_item_mode`** (migration
  0006) : l'organisateur peut réordonner même un cadeau verrouillé, exactement comme
  `is_priority` avant.
- **`lib/gift-item-sort.ts`** : `sortGiftItems` trie uniquement par `position`.
  `SortableGiftItem` perd `mode`/`is_priority`, gagne `position`. `estAttenue` conservée
  (repère visuel), `estTermine` redevenue interne.
- **`lib/supabase/types.ts`** : `position` ajoutée à la main aux Row/Insert/Update de
  `gift_items` (même pratique que les migrations précédentes en attente).
- **`app/compte/evenements/[slug]/gift-item-actions.ts`** :
  - nouvelle action `reorderGiftItems(slug, orderedIds)` — re-vérifie la session et la
    propriété de la liste, met à jour `position = index` pour chaque cadeau (N updates en
    parallèle, la policy RLS `gift_items_update_own_event` garantit déjà l'isolation),
    revalide `/compte/evenements/[slug]` **et** `/liste/[slug]`.
  - `createGiftItem` place le nouveau cadeau en tête (`position = min - 1`).
  - `updateGiftItemPriority` supprimée.
- **`components/gift-items/GiftItemsList.tsx`** (nouveau, client) : `@dnd-kit` (`core` +
  `sortable` + `modifiers` + `utilities`, nouvelles dépendances — distinctes de
  `@stripe/*`), `DndContext`/`SortableContext`, poignée dédiée à gauche de chaque carte
  (`PointerSensor` avec seuil 6px + `KeyboardSensor`, `touch-none` pour le tactile,
  `aria-label` explicite, annonces et instructions lecteur d'écran en français).
  Réordonnancement optimiste local + appel serveur, revert + message d'erreur si l'appel
  échoue. Resynchronisation de l'ordre local sur le serveur après revalidation via le
  pattern React de setState en phase de rendu (`initialItems !== prevInitial`), pas un
  `useEffect` (règle `react-hooks/set-state-in-effect`). Le glisser-déposer de toutes les
  cartes est désactivé tant qu'une carte est en cours d'édition/suppression (nouveau prop
  `onEditingChange` sur `GiftItemCard`) pour ne pas perdre une saisie sur un revalidate.
- **`components/gift-items/GiftItemCard.tsx`** : étoile ★ + `togglePriority` retirées,
  `is_priority` → `position` dans le type, `setMode` wrappe désormais `onEditingChange`.
- **`app/liste/[slug]/page.tsx`** + **`ListePubliqueClient.tsx`** : `select` et `.order`
  sur `position` au lieu de `created_at`/`is_priority` ; la souscription Realtime reflète
  aussi un changement de `position` (réordonnancement live chez un invité en train de
  consulter).
- **Testé** : `tsc`/`lint`/`build` propres. Rendu de `GiftItemsList` vérifié via une page
  de prévisualisation temporaire (données bouchon, 4 états — disponible, cotisation
  obligatoire, cagnotte en cours, réservé — supprimée ensuite) : les 4 cartes + poignées
  avec `aria-label` corrects, carte verrouillée bien « Non modifiable », aucun warning
  d'hydratation. **Pas testé** : le glisser-déposer interactif lui-même (pas de navigateur
  dans cet environnement) ni le flux complet contre une vraie session organisateur — la
  logique repose sur `@dnd-kit` (standard) et les patterns d'action serveur déjà éprouvés
  ailleurs. Migration `0022` appliquée dev + prod (backfill des `position` vérifié : contigus
  0..N par liste, réservés en fin de liste).

## Fondations SEO / indexation (3 septembre 2026)

Le site est resté `noindex` de fait tant que `maintenance_mode` était actif (tout `kdovie.com`
réécrit vers `/bientot-disponible`, elle-même `noindex`). Maintenance désormais coupée → le site
est crawlable, mais il n'avait aucune plomberie SEO. Audit mené en « boîte grise » (lecture du
source + `parse_html.py`/`content_quality.py` du skill `seo` sur le HTML réel — les scripts ne
peuvent pas atteindre le site depuis le sandbox : HTTPS externe = échec de certificat, localhost =
bloqué par leur module anti-SSRF). Étapes 1-2 du plan d'audit implémentées :

- **`lib/site-url.ts`** : le repli de `SITE_URL` passe de `https://kdovie.vercel.app` à
  `https://kdovie.com` (le domaine est en ligne). `NEXT_PUBLIC_SITE_URL` reste prioritaire —
  **à poser sur l'environnement dev** si les emails de test ne doivent pas pointer kdovie.com.
  **4 septembre** : `SITE_URL` normalise désormais une valeur sans protocole
  (`kdovie-git-dev-…vercel.app`) ou avec slash final — sinon `new URL(SITE_URL)` dans
  `metadataBase` faisait planter le build de la preview (`ERR_INVALID_URL` sur `/_not-found`).
  `NEXT_PUBLIC_SITE_URL` sur l'env preview Vercel était posée sans `https://`.
- **`lib/seo.ts`** (nouveau) : `DEFAULT_TITLE`, `DEFAULT_DESCRIPTION`, `SITE_NAME`, et le helper
  `pageMetadata({ title?, description, path, noindex? })` qui produit title + description +
  `alternates.canonical` + `openGraph` cohérents. `noindex` ⇒ `robots: { index: false, follow: true }`.
- **`app/robots.ts`** (nouveau) : `Allow: /`, `Disallow` sur `/compte/`, `/admin/`, `/api/`,
  `/auth/`, `/connexion`, `/liste/*/annuler/`, `/bientot-disponible` ; `Host` + `Sitemap`. Les
  pages `/liste/[slug]` restent crawlables (elles portent `noindex, follow` elles-mêmes — on ne
  coupe pas la circulation du PageRank interne).
- **`app/sitemap.ts`** (nouveau) : 8 routes publiques stables uniquement. **Jamais** `/liste/[slug]`
  (données perso), ni `/connexion`, `/auth/*`, `/compte/*`.
- **`app/layout.tsx`** : `metadataBase: new URL(SITE_URL)`, `title.default` + `title.template`
  (`"%s | Kdovie"`), `openGraph`/`twitter` par défaut, et un `<script type="application/ld+json">`
  **Organization + WebSite** reprenant les vraies données des mentions légales (Prowebia, SIREN
  992 497 891, TVA FR18992497891, adresse Clairy-Saulchoix, fondateur Thierry Lachat). Pas de
  `SearchAction` : `/recherche` cherche des personnes, pas le contenu du site.
- **Title/description uniques par route** (le bug initial : `/recherche` avait exactement le même
  `<title>Kdovie</title>` et la même description que l'accueil) : `app/page.tsx` (metadata via
  `pageMetadata`), `app/recherche/page.tsx` (`generateMetadata` — la page nue est indexable, les
  variantes `?q=…&city=…` passent `noindex`), et `description` ajoutée sur `/aide`, `/contact`,
  `/cgu`, `/cgv`, `/mentions-legales`, `/politique-de-confidentialite` (elles héritaient de la
  description de l'accueil).
- **`app/liste/[slug]/page.tsx`** : `generateMetadata` — titre « {nom} — la liste de {prénom} »,
  description, canonical, et **`robots: { index: false, follow: true }`** (données personnelles,
  jamais indexées, quelle que soit la visibilité). Repli « Liste introuvable » `noindex, nofollow`
  si l'événement n'existe pas / est supprimé.
- **Images Open Graph** (`next/og` `ImageResponse`, dessin 100 % flexbox, **pas de police custom**
  pour la robustesse de déploiement — la typo par défaut couvre les accents FR) :
  `app/opengraph-image.tsx` (accueil, statique) et `app/liste/[slug]/opengraph-image.tsx`
  (dynamique : nom de liste + prénom, `try/catch` → vignette générique en repli). C'est l'aperçu
  quand on colle un lien de liste dans WhatsApp/Messenger — auparavant nu.
- **`noindex` défensif** : `app/compte/layout.tsx` (nouveau, `noindex, nofollow`),
  `app/admin/layout.tsx` (metadata ajoutée), `app/connexion/page.tsx` (`noindex, follow`),
  `app/auth/confirmer/page.tsx` et `app/liste/[slug]/annuler/[reservationId]/page.tsx`
  (`noindex, nofollow` — jeton secret dans l'URL).

**Testé** : `tsc`/`lint`/`build` propres. Vérifié sur serveur de dev (curl) : `/robots.txt` et
`/sitemap.xml` bien générés, `<head>` de l'accueil avec title/description/canonical/OG/Twitter/
JSON-LD complets, `/recherche` désormais titre + description **uniques**, `?q=&city=` bien
`noindex`, `/connexion` `noindex, follow`, `/aide` description propre. `GET /opengraph-image` →
200 `image/png` 1200×630 (rendu vérifié par capture — charte respectée, accents OK) ; route OG
par liste → 200 avec repli générique sur slug inconnu.

**`noindex` sur les listes : validé par l'utilisateur le 3 septembre 2026.** Décision confirmée,
`/liste/[slug]` reste `noindex, follow` — plus un point ouvert.

**En-têtes de sécurité (M1) : fait le 3 septembre 2026.** `next.config.ts` → `headers()` sur
`/:path*` : `Strict-Transport-Security` (max-age 2 ans, includeSubDomains, sans `preload`),
`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`,
`Referrer-Policy: strict-origin-when-cross-origin`. **Volontairement pas** de Content-Security-Policy
(casserait GTM/Stripe/Supabase/next-font sans calibration) ni de Permissions-Policy (risque
d'interférence avec l'iframe d'onboarding Stripe qui peut demander la caméra) — à compléter plus
tard en testant contre le vrai flux Stripe. Vérifié sur serveur de dev (`curl -I`).

**Vignette de partage d'une liste — nom de l'auteur** : décision utilisateur du 3 septembre 2026,
**prénom seul** (« La liste de {prénom} »), cohérent avec ce qu'affiche la page publique
`/liste/[slug]`. Ne s'affiche que si l'organisateur a renseigné son prénom sur `/compte/profil`
(rappel : `first_name` n'est aujourd'hui obligatoire que pour activer la recherche publique).

**Bug corrigé dans la foulée (3 septembre 2026) — le prénom ne s'affichait à personne** : après
test réel (Facebook), constat que « La liste de {prénom} » n'apparaissait ni sur la vignette ni sur
la page publique, même prénom renseigné. Cause : depuis le passage `display_name` → `first_name`
(migration 0021, 25 août), **aucun accès anon à `first_name` n'existait** — jamais accordé en
colonne à anon, et `search_organizers` ne le renvoie que pour `searchable = true`. Donc
`profiles.select("first_name")` renvoyait `[]` pour tout invité / robot Facebook (tous anonymes) ;
« liste de {prénom} » ne marchait que pour l'organisateur regardant sa propre liste. (Constaté
aussi : migration 0008 — grant colonne `display_name` à anon — semble ne jamais avoir été appliquée
en prod ; sans effet puisque `display_name` n'est plus lu nulle part.)
→ **Migration `0023_list_organizer_first_name.sql`** (appliquée dev + prod le 3 septembre,
RPC vérifiée en tant qu'anon sur les deux bases : renvoie bien le prénom pour un slug de liste
ouverte, `null` pour un slug inconnu, et `profiles.first_name` reste inaccessible en direct à
anon) : fonction `get_list_organizer_first_name(p_slug)` `security definer`,
`grant execute ... to anon` — même
patron que `search_organizers`, renvoie le prénom uniquement dans le contexte d'une liste précise
identifiée par son slug (« tu as le lien → tu vois le prénom de l'auteur »), jamais un accès large à
`profiles`. `app/liste/[slug]/page.tsx` (page + `generateMetadata`) et
`app/liste/[slug]/opengraph-image.tsx` passent par cette RPC au lieu de `profiles.select`.
`lib/supabase/types.ts` mis à jour à la main. Repli gracieux si la fonction n'existe pas encore
(RPC en erreur → `null` → vignette/page sans auteur, comme avant) : déployable avant l'application
de la migration, sans régression.
→ **Après application** : forcer Facebook à re-scanner via le
[Sharing Debugger](https://developers.facebook.com/tools/debug/) (FB cache les données OG jusqu'à
~30 jours).

**Deux bugs découverts via le Sharing Debugger après application de 0023 (3-4 septembre 2026) :**

1. **Redirection www ↔ non-www** : le domaine Vercel avait `www.kdovie.com` comme principal
   (non-www → 308 → www), alors que tout le code déclare `https://kdovie.com` (sans www). Facebook
   tournait en rond entre les deux et abandonnait l'aperçu. **Corrigé côté Vercel par l'utilisateur**
   (Settings → Domains → `kdovie.com` sans www = Primary, `www` redirige vers lui). Aucun changement
   de code — `SITE_URL` = `https://kdovie.com` est bien la valeur voulue partout.
2. **Image OG de liste : crash Satori** (`Expected <div> to have explicit "display: flex" … if it
   has more than one child node`). Le `<div>La liste de {prenom}</div>` compte « La liste de » +
   `{prenom}` comme deux enfants → Satori exige `display:flex`. Invisible tant que `prenom` était
   `null` (avant 0023) ; est apparu dès que la RPC a renvoyé un vrai prénom. **Corrigé** : template
   literal `{`La liste de ${prenom}`}` (un seul nœud enfant). Règle Satori à garder en tête pour
   toute future `ImageResponse` : un `<div>` avec du texte **+** une interpolation = deux enfants,
   soit `display:flex`, soit fusionner en un seul template literal.
   Au passage, `app/liste/[slug]/opengraph-image.tsx` a été réécrit sans `@/lib/supabase/server`
   (donc sans `cookies()`, fragile dans le contexte d'une route `opengraph-image`) : appels REST
   Supabase directs en clé anon, `AbortSignal.timeout(3500)`, repli vignette générique sur toute
   erreur. `export const runtime = "nodejs"` explicite sur les deux routes OG.

**Reste à faire (hors étapes 1-2)** : ~~soumettre le sitemap dans Search Console~~ **fait (4
septembre 2026)**, sitemap déposé par l'utilisateur (Search Console déjà vérifié par DNS TXT) ;
mesures CWV terrain via `/seo google` une fois du trafic réel + une clé API Google posée ; plan
éditorial via `/seo cluster` (M5) ; police custom sur les images OG si on veut la vraie typo
Quicksand ; éventuellement CSP + Permissions-Policy (M1 étendu, à tester contre Stripe).

### Alerte Search Console « Erreur liée à des redirections » sur `/` — fausse alerte, crawl antérieur au correctif www (7 septembre 2026)

L'utilisateur a signalé un rapport d'inspection d'URL Search Console pour `https://kdovie.com/`
indiquant « Cette URL n'a pas été indexée » avec pour cause « Erreur liée à des redirections »,
daté du **3 septembre 2026, 18:15:23** (Googlebot pour smartphone).

**Diagnostic (pas une supposition, vérifié par requêtes réelles)** : cette date de crawl tombe
**avant ou pile pendant** la fenêtre du correctif déjà documenté dans "Fondations SEO" ci-dessus
(*"Redirection www ↔ non-www"*, corrigé côté Vercel par l'utilisateur le 3-4 septembre — le domaine
Vercel avait `www.kdovie.com` en Primary, ce qui faisait boucler certains robots entre www et
non-www). Trois requêtes réelles refaites aujourd'hui (`https://kdovie.com/`,
`https://www.kdovie.com/`, `http://kdovie.com/`) redirigent toutes proprement en une seule étape
vers `https://kdovie.com`, 200, avec un `<head>` complet (canonical, OG, title/description) — aucun
symptôme de boucle ou de chaîne de redirection excessive aujourd'hui. **Confirmé indépendamment par
l'utilisateur via l'outil « Tester l'URL en direct » de Search Console** : « Google a accès à cette
URL. Si elle est indexée et sélectionnée comme URL canonique, elle pourra figurer dans les résultats
de recherche. »

**Explication** : le rapport « Inspection de l'URL » affiche le résultat du **dernier crawl déjà
effectué** (une donnée mise en cache, potentiellement obsolète), alors que « Tester l'URL en direct »
déclenche une **récupération fraîche à l'instant présent** — les deux peuvent diverger juste après
un correctif tant que Google n'a pas re-crawlé. Le crawl du 3 septembre 18:15 a très probablement
attrapé le site pendant/juste avant la bascule du domaine primaire sur Vercel ; le test en direct
d'aujourd'hui, après correctif, réussit.

**Aucune action côté code** : rien à corriger, le mécanisme déjà en place (`SITE_URL` sans www,
domaine Vercel avec `kdovie.com` en Primary) est correct. **Action recommandée côté utilisateur** :
dans Search Console, sur l'écran d'inspection de l'URL, cliquer sur **« Demander une indexation »**
(disponible après un test en direct réussi) pour forcer Google à re-crawler `/` et rafraîchir le
rapport avec le résultat à jour — sinon l'ancien rapport (basé sur le crawl du 3 septembre) peut
rester affiché jusqu'au prochain crawl naturel de Google, sans que ça reflète un vrai problème
actuel.

## Menu hamburger mobile pour la nav anonyme (4 septembre 2026)

Bug signalé par l'utilisateur : sur mobile, un visiteur non connecté ne voyait **aucune
navigation**, notamment aucun moyen d'atteindre `/recherche`. Cause : dans `NavAnonyme.tsx`
(31 août), tout le bloc de liens était en `hidden md:flex` → invisible sous 768px, seul « Se
connecter » restait. Touchait toutes les pages, accueil compris (les ancres « Comment ça
marche »… disparaissaient aussi sur mobile). `NavConnecte` n'était pas concerné (jamais masqué,
les 3 liens passent à la ligne).

Décision utilisateur : **menu hamburger complet, mais « Retrouver une liste » et « Se connecter »
restent bien visibles** hors du menu.

- **`NavAnonyme.tsx`** devient un composant client (état d'ouverture, `Escape` + clic-extérieur
  pour fermer, `aria-expanded`/`aria-controls`/`aria-label`).
  - **Desktop (md+)** : inchangé — 4 ancres + « Retrouver une liste » + bouton « Se connecter »,
    tout en ligne.
  - **Mobile (<md)** : bouton « 🔍 Rechercher » (→ `/recherche`) + bouton « Se connecter »,
    toujours visibles ; bouton hamburger qui ouvre un panneau (`absolute right-0 top-full`) avec
    les 4 ancres d'accueil. Le lien « Retrouver une liste » desktop est doublé d'un bouton
    « Rechercher » compact `md:hidden` (même `href`), plutôt qu'un simple `md:hidden` sur le
    texte long qui débordait.
  - Conteneur en `flex` (pas `flex-wrap`) + `flex-none`/`whitespace-nowrap` sur les boutons : le
    trio Rechercher / Se connecter / ☰ reste groupé, il wrappe sous le logo d'un bloc via le
    `flex-wrap` du `<header>`, jamais en escalier.
**Retouche mise en page (4 septembre, retour utilisateur)** : le hamburger était sur la même
ligne que les 2 boutons, l'utilisateur le voulait **seul sur la ligne du logo, aligné à droite**,
les boutons « Rechercher » / « Se connecter » sur une 2e ligne dessous.
- La racine de `NavAnonyme` passe en **`display: contents`** sur mobile (`className="contents
  md:flex …"`) : ses enfants remontent dans le flex du `<header>` (`justify-between`), le hamburger
  se cale donc à droite du logo tout seul ; un `<div className="h-0 w-full md:hidden">` juste après
  force « Rechercher » + « Se connecter » sur la ligne suivante. **Aucun `<header>` modifié.** Le
  panneau du hamburger est ancré (`relative`) sur le conteneur des 2 boutons.
- Marche uniquement si le logo est compact sur mobile. Les 2 seules pages où la baseline « Un seul
  compte… » restait visible sous le logo en mobile (`app/connexion/page.tsx`,
  `app/liste/[slug]/not-found.tsx`) passent la baseline en `hidden sm:block` — même traitement que
  `app/liste/[slug]/page.tsx` déjà en place. (Accueil et pages `PageLegale` ont déjà un logo sans
  baseline.)

- **Testé** : `tsc`/`lint`/`build` propres. Captures Playwright (chromium bundlé du skill `seo`,
  `PLAYWRIGHT_BROWSERS_PATH=~/.claude/skills/seo/ms-playwright` +
  `~/.claude/skills/seo/.venv/bin/python3` — le projet lui-même n'a pas Playwright) à
  375 / 390 / 760 / 1280 px sur `/`, `/connexion`, `/aide`, menu ouvert inclus — hamburger seul sur
  la ligne du logo aligné à droite, « Rechercher » / « Se connecter » **centrés** sur la 2e ligne
  (retour utilisateur du 4 septembre : les avait d'abord alignés à droite), panneau correct,
  desktop identique à avant.

## État des migrations Supabase — historique non fiable (4 septembre 2026)

L'application des migrations en prod/dev s'est faite au fil de l'eau par l'utilisateur, pas en une
passe, et **le champ « appliquée / pas encore appliquée » disséminé dans les sections ci-dessus
reflète l'état au moment de l'écriture, pas l'état réel actuel**. Cas concrets rencontrés :

- **`0004_events_type_optional.sql` : jamais appliquée en prod jusqu'au 3 septembre 2026.**
  Découverte en diagnostiquant une erreur « Une erreur est survenue, réessayez » à la création
  d'une liste **sans type** sur `kdovie.com` — `events.type` avait toujours sa contrainte
  `not null` d'origine. Reproduite en base (`null value in column "type"`), corrigée par
  l'utilisateur via le SQL Editor (`alter column type drop not null` + recréation du check
  autorisant `null`), re-vérifiée OK. Créer une liste avec un type précis n'avait jamais posé
  problème, d'où la découverte tardive.
- **`0008_profiles_public_display_name.sql` : semble ne jamais avoir été appliquée en prod**
  (constaté via l'accès anon nul à `profiles`, voir "Fondations SEO" > bug prénom). Sans
  conséquence — `display_name` n'est plus lu publiquement.
- **`0007_gift_items_source_url_optional.sql` : jamais appliquée en prod jusqu'au 5 septembre
  2026**, découverte en marge du chantier extension navigateur (voir cette section plus bas) —
  contrairement à ce qu'affirmait à tort la note "appliquée depuis" ajoutée sur cette migration
  dans l'historique ci-dessous. **Conséquence réelle, pas juste théorique** : l'onglet "Saisie
  manuelle" du formulaire "Ajouter un cadeau" était cassé en prod (`gift_items.source_url` toujours
  `not null`, tout ajout sans lien produit échouait). **Appliquée par l'utilisateur le 5 septembre
  2026 sur dev et prod, re-vérifiée** : un insert de test sans `source_url` échoue désormais sur la
  contrainte de clé étrangère (événement inexistant), plus sur `source_url` — la colonne est bien
  nullable.

**Migrations confirmées appliquées dev + prod à ce jour** (vérifiées par requête REST directe) :
au moins `0009` → `0023` (colonnes `fee_mode`, `deleted_at`, `is_admin`, `is_priority`,
`original_title`, `disabled`, `welcome_email_sent_at`, `app_settings`, `searchable`/`first_name`/…,
`position`, et la fonction `get_list_organizer_first_name`). Avant de supposer qu'une migration
plus ancienne est en place, **vérifier en base** plutôt que se fier à ce fichier.

## Fiabiliser l'état des migrations Supabase, une fois pour toutes (7 septembre 2026)

Décision du 7 septembre 2026, en réponse à la question de l'utilisateur *"je crois qu'il y a
toujours des soucis de référencement par rapport aux migrations... comment régler ça une fois pour
toute ?"* — fait suite à la découverte répétée (`0004`, `0007`, `0008`, voir section précédente) de
migrations écrites, parfois même notées "appliquée depuis" dans ce fichier, mais en réalité jamais
réellement en place en prod.

### Cause racine, pas juste le symptôme

Le vrai problème n'est pas "certaines migrations n'ont pas été appliquées" (ça, c'est le symptôme
récurrent) — c'est que **l'état "appliqué" a parfois été obtenu en tapant du SQL à la main dans le
SQL Editor Supabase**, plutôt qu'en passant par `supabase db push` (déjà arrivé au moins une fois,
voir `0019` réparée via `supabase migration repair` après une application manuelle). Une application
manuelle modifie bien le schéma réel, mais **ne renseigne jamais la table de suivi de la CLI**
(`supabase_migrations.schema_migrations`) — donc `supabase migration list` peut afficher "non
appliquée" pour une migration en réalité déjà en place, et à l'inverse une note optimiste a pu être
écrite dans ce fichier sans jamais avoir été vérifiée en base (exactement ce qui s'est produit pour
`0007`/`0008`, découvertes cassées en prod des semaines après avoir été notées "faites"). Tant que
cette double source de vérité (fichier de notes vs. état réel) n'est pas réconciliée une bonne fois,
le problème reviendra à chaque nouvelle migration.

### Réconciliation complète à faire une fois, pour repartir propre

Nécessite l'accès Supabase (CLI liée au projet, ou URL + clé de service) — hors de portée de cette
conversation de cadrage, **à exécuter dans Claude Code** :

1. Sur dev **et** prod séparément : `supabase migration list` (après `supabase link` sur le bon
   projet, ou `--db-url` direct) pour obtenir l'état déclaré par la CLI, colonne `Local` vs.
   `Remote`, migration par migration.
2. Pour chaque écart (`Local` présent, `Remote` absent) : **ne jamais se fier à la liste CLI seule**
   — vérifier le schéma réel (`information_schema.columns`/`.routines`, ou une requête REST ciblée,
   même méthode déjà pratiquée pour confirmer `0009`→`0023`) pour savoir si la migration est
   *réellement* appliquée ou pas, indépendamment de ce que dit la table de suivi.
   - Schéma confirme "pas appliqué" : l'appliquer pour de vrai via `supabase db push` (jamais SQL
     Editor).
   - Schéma confirme "déjà appliqué" (cas d'une application manuelle passée, non trackée) :
     `supabase migration repair --status applied <version>` pour resynchroniser la table de suivi
     sans rejouer le SQL (rejouer un `create table`/`alter column` déjà en place échouerait).
3. Répéter jusqu'à `supabase migration list` = `Local = Remote` sur toute la ligne, **sur les deux
   bases**, pas seulement une.
4. Une fois réconcilié, pas besoin de corriger rétroactivement chaque mention "appliquée
   depuis"/"pas encore appliquée" éparpillée dans l'historique de ce fichier — la garantie vient
   désormais du process ci-dessous, pas d'une note figée à une date passée.

### Règle pour ne plus jamais revivre ça

- **Plus jamais de SQL à la main dans le SQL Editor Supabase pour un changement de schéma** —
  toujours un fichier de migration versionné + `supabase db push`. Si une correction manuelle en
  urgence est vraiment inévitable, la faire suivre **immédiatement** (même session, pas "plus
  tard") d'un `supabase migration repair` pour que la table de suivi reste vraie, et le noter dans
  CLAUDE.md à ce moment précis.
- **Ne plus écrire "migration appliquée" dans ce fichier sans l'avoir vérifié au moment de
  l'écrire** — via `supabase migration list` ou une requête REST directe, jamais sur la base d'une
  intention ("l'utilisateur va l'appliquer" n'est pas "c'est fait", ne pas confondre les deux dans
  la formulation).
- **Avant de commencer un nouveau chantier qui touche au schéma**, réflexe simple : `supabase
  migration list` sur la base concernée en tout début de tâche, pour repartir d'un état vérifié
  plutôt que de la mémoire de ce fichier.

**Statut : réconciliation TERMINÉE le 7 septembre 2026 (CLI installée + `supabase login` par
l'utilisateur). DEV et PROD : `supabase migration list` = `Local = Remote` sur `0001`→`0026`.**

Résolution de `0006` (jamais appliquée en prod) : option (b) validée par l'utilisateur — nouvelle
migration `0026_protect_gift_item_delete_service_role.sql` qui fait tester à
`protect_gift_item_delete` le rôle via `auth.role()` (et non `current_user`), puis `supabase db
push --include-all` de `0006` + `0026` sur dev et prod.
- **Pourquoi `auth.role()` et pas `current_user`** : lors d'un `DELETE FROM events` en cascade,
  PostgreSQL exécute les triggers des lignes `gift_items` supprimées sous le rôle **propriétaire de
  la table (`postgres`)**, pas sous le rôle de session — vérifié en conditions réelles
  (`current_user` = `postgres` dans le trigger de cascade). Le GUC `request.jwt.claims` posé par
  PostgREST, lui, persiste sur toute la transaction, donc `auth.role()` renvoie bien `service_role`
  même dans le trigger de cascade.
- **Testé sur dev ET prod** (transactions annulées, aucun résidu) : (1) hard-delete d'une liste
  contenant un cadeau `reserve` via le client service_role → **réussit** (cascade non bloquée) ;
  (2) suppression directe d'un cadeau verrouillé en rôle `authenticated` → **bloquée** comme prévu.
- Effet net : en prod, le verrouillage édition/suppression d'un cadeau agi par un invité est
  désormais garanti par un trigger Postgres (`0006`), plus seulement par le `disabled` côté UI ;
  et le hard-delete admin d'une liste (`deleteEventPermanently`) continue de passer même sur des
  listes avec activité.

Méthode : `supabase link` sur chaque projet → `supabase migration list --linked` pour l'état de la
table de suivi CLI → `supabase db dump --linked` pour vérifier le **schéma réel** (fonctions,
triggers, policies, colonnes) → `supabase migration repair --status applied <versions>` pour
chaque version dont le schéma confirme la présence mais que le suivi ignorait (application manuelle
passée, non trackée). Aucune écriture de schéma, sauf `db push` là où une version manque
réellement.

- **DEV (`hvyinuoebkzghrbcbnqa`)** : le suivi CLI connaissait `0001`→`0019` ; `db dump` confirme
  que `0020`→`0025` sont bien en place dans le schéma. `repair --status applied 0020…0025` →
  **`supabase migration list` : `Local = Remote` sur toute la ligne. Réconcilié.**
- **PROD (`ppsaiaesnvwnkzjisvdr`)** : le suivi CLI ne connaissait que `0001`/`0002` (tout le reste
  appliqué à la main dans le SQL Editor, jamais tracké). `db dump` confirme que le schéma a bien
  l'effet de **toutes les migrations sauf `0006`** — colonnes, tables, fonctions RPC, grants anon,
  colonnes rendues nullables (`0004`/`0007`/`0012`), publication temps réel (`0003`), corps
  idempotent de `confirm_contribution` (`0016`) : tous présents. `repair --status applied` passé
  pour ces 22 versions (`0003`–`0005`, `0007`–`0025`), puis `db push --include-all` pour `0006` +
  `0026` (voir ci-dessus). **`supabase migration list` : `Local = Remote` sur `0001`→`0026`.
  Réconcilié.**
- **`0006` n'avait jamais été appliquée en prod** (confirmé par `db dump` : `protect_gift_item_delete`
  et le trigger `gift_items_protect_delete` absents, `protect_gift_item_mode` encore en version
  `0002`). La note "0006 appliquée depuis" ailleurs dans ce fichier était fausse — corrigée sur
  place. Résolu via `0026` (voir bloc "Statut" ci-dessus).
- **`supabase migration list` reste l'outil de vérité** : `Local = Remote` partout = réconcilié.

## Mode maintenance : coupé en prod (depuis ~début septembre 2026)

`app_settings.maintenance_mode` est à **`false`** en prod — `kdovie.com` sert le vrai site à tout
le monde, plus la page « bientôt disponible ». Les sections "Page d'attente en production" et
"Bouton admin pour basculer le mode maintenance" ci-dessus décrivent le mécanisme, qui reste en
place et réactivable depuis `/admin` ; seul l'état courant a changé. Conséquence directe : tout
merge sur `main` est immédiatement public, et le travail SEO (crawl Google, aperçus de partage)
compte pour de vrai.

## Extension navigateur Chrome — ajouter un cadeau depuis n'importe quel site (5 septembre 2026)

Chantier greenlighté par l'utilisateur — **supersède la décision "hors périmètre v1"** de la
section "Périmètre fonctionnel du MVP" en tête de fichier, qui listait "extension navigateur
dédiée" comme backlog v2 (ligne mise à jour en conséquence). Décisions tranchées avec
l'utilisateur, à ne pas redébattre :

- **Extraction en lisant la page déjà ouverte (DOM), pas un nouvel appel serveur.** L'extension
  tourne dans l'onglet actif de l'organisateur et lit le HTML déjà rendu par le navigateur (après
  exécution du JavaScript du site) — contourne structurellement les blocages anti-bot qui
  touchent aujourd'hui le pipeline serveur (Cloudflare/DataDome sur Décathlon, Sephora, Maisons du
  Monde ; rendu 100 % client sur Fnac — voir "Fiabilisation du scraping multi-marchands"). Le
  pipeline serveur existant (ScrapingAnt → Bright Data pour Amazon → fetch direct → saisie
  manuelle) reste strictement inchangé pour le flux "coller une URL" déjà en place sur
  `/compte/evenements/[slug]` — l'extension est un second canal d'ajout, pas un remplacement.
- **Chrome (Manifest V3) reste la base de code unique.** Edge/Brave/Opera (même moteur Chromium)
  en bénéficient gratuitement sans travail supplémentaire au-delà d'un dépôt séparé sur leur store
  respectif — voir "Extension pour Microsoft Edge" plus bas, greenlightée le 6 septembre 2026.
  **Safari également greenlighté le 6 septembre 2026** — voir "Extension pour Safari" plus bas,
  effort de portage distinct assumé par l'utilisateur (Xcode, compte Apple Developer payant,
  99 $/an). Firefox reste hors périmètre pour l'instant (API WebExtensions différentes, pas
  demandé par l'utilisateur) — à reconsidérer séparément si besoin un jour.
- **Décision du 6 septembre 2026 : l'utilisateur veut couvrir les principaux navigateurs et est
  prêt à payer les frais nécessaires côté Microsoft et Apple.** Séquencement assumé : Chrome
  d'abord (déjà codé, reste à publier), Edge et Safari ensuite, une fois l'extension Chrome
  validée et stable en usage réel — pas les trois en parallèle dès le départ.
- **Authentification par session partagée avec kdovie.com** : pas de connexion séparée dans
  l'extension. Si l'organisateur est déjà connecté sur kdovie.com dans le même navigateur,
  l'extension réutilise ce cookie de session (Supabase Auth) pour ses appels à l'API Kdovie. Si
  aucune session active n'est détectée, le popup affiche simplement une invitation à se connecter
  sur kdovie.com d'abord — pas de flux de connexion dupliqué à construire dans l'extension.

### Parcours utilisateur

1. L'organisateur navigue sur un site marchand quelconque, tombe sur un produit qu'il veut ajouter
   à une de ses listes.
2. Il clique sur l'icône de l'extension dans la barre d'outils Chrome.
3. Le popup affiche un aperçu extrait de la page (titre, prix, image), **toujours modifiable avant
   envoi** — même principe que le reste du produit : jamais de valeur inventée, l'organisateur
   corrige à la main si l'extraction est imparfaite.
4. Un sélecteur déroulant liste ses listes existantes (brouillon et ouvertes confondues,
   `deleted_at is null` — aucune restriction de statut, cohérent avec le comportement déjà en
   place sur la page de gestion). L'organisateur choisit la liste cible.
5. Bouton "Ajouter à ma liste" → confirmation dans le popup + lien "Voir dans Kdovie" vers la page
   de gestion de la liste concernée.

### Extraction côté extension

Un content script (ou une injection à la demande via `chrome.scripting.executeScript` au clic sur
l'icône, voir "Permissions" ci-dessous) relit la page avec les APIs DOM natives du navigateur, en
reprenant le même ordre de priorité déjà documenté dans "Scraping des métadonnées d'article" —
mais implémenté nativement (`document.querySelector`, pas `cheerio`, puisqu'on lit un DOM déjà
vivant, pas du HTML brut) :

1. JSON-LD `Product`/`Offer` (`<script type="application/ld+json">`, y compris les nœuds imbriqués
   sous `mainEntity`, comme déjà géré côté serveur).
2. Balises Open Graph (`og:title`, `og:image`, `og:price:amount`/`product:price:amount`).
3. Microdonnées schema.org (`itemprop="name"/"image"/"price"`).
4. Repli générique sur des sélecteurs de prix visibles (même liste que
   `GENERIC_PRICE_SELECTORS` documentée plus haut), et repli Amazon spécifique si le domaine est
   `amazon.fr`.
5. `<title>` en dernier recours pour le titre seul.
6. Si aucun prix trouvé : champ laissé vide, jamais de prix inventé — comme partout ailleurs dans
   l'app.

**Ne pas dupliquer aveuglément `lib/scrape-article.ts`** (fonction cheerio, runtime Node) — écrire
un parseur équivalent mais natif DOM dans le code de l'extension, les deux partageant la même
logique de priorité documentée mais pas le même code (runtimes différents : cheerio côté serveur
pour le flux "coller une URL", DOM natif côté extension). Garder les deux implémentations
alignées manuellement si la logique évolue d'un côté.

**Devise** : si un prix est trouvé mais que la devise détectée n'est pas EUR (rare sur un site
`.fr`, mais possible), laisser le prix vide plutôt que de stocker un montant dans la mauvaise
devise — même principe que le mapping Bright Data.

**Lien affilié Amazon** : aucun changement — l'extension stocke `source_url` telle quelle (URL du
produit, sans tag), le tag `AMAZON_ASSOCIATE_TAG` continue d'être appliqué à l'affichage côté
serveur (`getAffiliateLink`, calculé à chaque rendu de `/liste/[slug]`), pas à l'ajout. Cohérent
avec la note déjà actée dans "Liens d'affiliation" (rafraîchir plutôt que générer une fois).

### Nouvelles routes API côté Kdovie (à construire)

L'extension ne peut pas appeler une Server Action Next.js directement (cross-origin, pas de
contexte de formulaire) — deux nouvelles Route Handlers, appelées en
`fetch(..., { credentials: "include" })` depuis l'extension :

- **`GET /api/extension/me`** : vérifie la session (même client Supabase serveur que le reste de
  l'app), renvoie soit `{ connecte: false }` soit `{ connecte: true, listes: [{ id, slug, name,
  status }] }` — la liste des événements de l'organisateur, `deleted_at is null`, triés par date
  de création décroissante. Réutilise la même requête que `/compte` (dashboard), pas une nouvelle
  logique de filtrage.
- **`POST /api/extension/gift-items`** : crée l'article sur la liste choisie (`event_id`, `title`,
  `price_cents`, `image_url`, `source_url`, `description` optionnelle). **Réutiliser la logique de
  `createGiftItem`** (`app/compte/evenements/[slug]/gift-item-actions.ts`) plutôt que la réécrire —
  factoriser le cœur de cette fonction (validation, insertion, `position = min - 1` pour placer en
  tête, voir "Glisser-déposer pour réordonner les cadeaux") dans une fonction partagée appelée à la
  fois par la Server Action existante et cette nouvelle route. Vérification `organizer_id =
  user.id` sur la liste ciblée, comme partout ailleurs dans l'app — jamais de confiance aveugle
  dans un `event_id` fourni par le client.

**CORS/permissions à vérifier à l'implémentation, pas à supposer** : une extension Chrome avec
`host_permissions` déclarant `https://kdovie.com/*` dans son manifest est en principe exemptée des
restrictions CORS du navigateur pour ce domaine (comportement documenté des extensions Manifest
V3) — mais à confirmer par un test réel plutôt qu'à assumer, avant de configurer quoi que ce soit
côté `next.config.ts`/routes API. Si un souci CORS apparaît malgré tout, prévoir les en-têtes
`Access-Control-Allow-Origin`/`Access-Control-Allow-Credentials` ciblant spécifiquement l'origine
`chrome-extension://<id de l'extension publiée>` (pas un wildcard `*`, incompatible avec
`credentials: "include"`).

### Permissions du manifest (Manifest V3)

- **`activeTab`** plutôt qu'un accès large `<all_urls>` permanent : l'extension n'agit que sur
  l'onglet actif au moment où l'organisateur clique sur son icône — réduit la surface de
  permission demandée à l'installation (meilleur pour la validation Chrome Web Store, plus
  rassurant pour l'utilisateur), cohérent avec l'usage réel (jamais besoin de tourner en
  arrière-plan sur tous les sites visités).
- **`host_permissions` pour `https://kdovie.com/*`** uniquement (appels API + cookie de session),
  pas plus large.
- **`scripting`** pour injecter le parseur DOM à la demande dans l'onglet actif au clic sur
  l'icône.
- Pas de permission `cookies` explicite nécessaire si l'authentification passe par un simple
  `fetch({ credentials: "include" })` depuis le background/popup vers `kdovie.com` — le navigateur
  attache automatiquement le cookie de session existant sur les requêtes vers ce domaine, sans que
  l'extension ait besoin de le lire elle-même.

### Emplacement et outillage dans le repo

- Nouveau dossier à la racine du repo, ex. `extension-chrome/` — à côté de l'app Next.js, pas
  dedans. `package.json`/outillage séparés (pas de dépendance à Next.js, aucun conflit avec son
  build) : TypeScript + un bundler léger (esbuild ou Vite en mode extension, à choisir à
  l'implémentation) qui produit un dossier `dist/` avec le manifest, le popup (HTML/CSS/JS) et le
  parseur DOM.
- **Développement/test local, sans publication** : Chrome → `chrome://extensions` → mode
  développeur activé → "Charger l'extension non empaquetée" en pointant sur
  `extension-chrome/dist/` — permet de tester en conditions réelles contre de vrais sites
  marchands et contre kdovie.com (ou l'alias `dev`, voir "Environnements dev/prod séparés", si on
  veut tester sans toucher la prod) sans attendre une validation Chrome Web Store.
- **Ne touche jamais au déploiement Vercel de l'app** : ce dossier n'est jamais buildé ni servi
  par Next.js. Les deux seules parties qui vivent réellement dans l'app Next.js sont les
  nouvelles routes API (`app/api/extension/me`, `app/api/extension/gift-items`) décrites plus
  haut — elles se déploient normalement avec le reste du site à chaque push, comme n'importe
  quelle autre route.
- **Qui la code** : comme le reste du produit, Claude Code, dans une session ayant accès au repo
  — cette section de CLAUDE.md est le brief à lui donner tel quel (ex. "Lis la section 'Extension
  navigateur Chrome' de CLAUDE.md et commence l'implémentation"), pas un travail à faire depuis
  Cowork.
- **Publication réelle** : une fois testée en local, empaqueter (zip du dossier `dist/`) et
  soumettre via le compte développeur Chrome Web Store de l'utilisateur (voir "Distribution"
  ci-dessous) — étape manuelle côté utilisateur, pas automatisable depuis Claude Code.
- **Safari** : le projet Xcode généré par le convertisseur Apple (voir "Extension pour Safari"
  plus bas) vit dans un nouveau dossier séparé à la racine du repo, ex. `extension-safari/` —
  distinct de `extension-chrome/`, généré une fois à partir de son `dist/` puis maintenu à part
  (ce n'est plus de simples fichiers JS/HTML/CSS mais un vrai projet Xcode). Compilation/signature
  uniquement possible sur un Mac avec Xcode installé — pas faisable depuis l'environnement Linux
  habituel de Claude Code, cette étape se fait sur la machine de l'utilisateur.

### Distribution — Chrome Web Store

Nécessite un compte développeur (frais unique, à créer par l'utilisateur, comme tous les comptes
tiers du projet), icônes/captures d'écran, et une politique de confidentialité spécifique à
l'extension : peut réutiliser `/politique-de-confidentialite` existante en y ajoutant un
paragraphe dédié (données lues : contenu de la page active au moment du clic ; données envoyées :
titre/prix/image/URL du produit vers l'API Kdovie, uniquement à l'initiative explicite de
l'organisateur, jamais en arrière-plan). Ces icônes/captures/texte de confidentialité sont
réutilisés tels quels pour Edge et Safari ci-dessous, pas à refaire trois fois.

**Action à faire, bloquante pour la soumission (7 septembre 2026)** : ce paragraphe dédié n'a
**jamais été ajouté** sur `/politique-de-confidentialite` en prod — confirmé par l'utilisateur en
préparant la soumission réelle sur le Chrome Web Store. Le store impose une URL de politique de
confidentialité valide au moment du dépôt de la fiche, donc c'est un prérequis avant de pouvoir
finaliser la soumission (pas juste "à faire un jour"). À ajouter dans
`app/politique-de-confidentialite/page.tsx`, section "4. À qui transmettons-nous vos données ?"
(ou une nouvelle sous-section dédiée juste après) — texte du paragraphe déjà rédigé ci-dessus,
reprendre tel quel plutôt qu'en improviser un autre : *"L'extension navigateur Kdovie lit le
contenu de la page active uniquement au moment où vous cliquez sur son icône, et n'envoie que le
titre, le prix, l'image et l'URL du produit détecté vers l'API Kdovie — uniquement à votre
initiative explicite, jamais en arrière-plan ni sans action de votre part."* (formulation à
ajuster librement, le fond doit couvrir : quand la lecture a lieu, quelles données sont envoyées,
et le caractère explicite/non automatique de l'envoi).

**Précision sur l'emplacement réel de l'extension, pour ne pas se fier au brief initial** : le
dossier dans le repo s'appelle `extension/` (pas `extension-chrome/` comme supposé plus haut dans
cette section) et **ne contient pas de dossier `dist/`** — pas de vraie étape de build utilisée au
final (JS/HTML/CSS directement à la racine du dossier : `content/`, `icons/`, `manifest.json`,
`popup.css`/`popup.html`/`popup.js`, `README.md`). Le zip à soumettre au Chrome Web Store est donc
directement le contenu de `extension/` (moins `README.md`, ignoré sans conséquence), zippé avec
`manifest.json` à la racine de l'archive — pas de `extension/dist/` à chercher, ce chemin n'existe
pas. **Confirmé par l'utilisateur (7 septembre 2026) : le zip a déjà été constitué ainsi**
(`content/`, `icons/`, `manifest.json`, `popup.css/html/js` à la racine de l'archive), déposé dans
le Developer Dashboard.

### Brief pour Claude Code : finaliser les prérequis de soumission (7 septembre 2026)

L'utilisateur est en train de soumettre pour de vrai sur le Chrome Web Store et a demandé ce
brief — deux tâches concrètes, dans cet ordre (la première bloque la soumission, la seconde
l'accompagne) :

**1. Ajouter le paragraphe de confidentialité dédié à l'extension** (voir "Action à faire,
bloquante" juste au-dessus) — texte déjà rédigé, à intégrer dans
`app/politique-de-confidentialite/page.tsx`. Prérequis strict : le Chrome Web Store exige une URL
de politique de confidentialité valide au moment du dépôt de la fiche.

**2. Générer de vraies captures d'écran du popup pour la fiche produit** (1280×800 ou 640×400,
au moins 1 obligatoire, jusqu'à 5 acceptées) — réutiliser exactement la méthode Playwright déjà
employée pour tester ce même popup (voir "Bug confirmé en conditions réelles : session non
détectée"/"tous les états du popup affichés en même temps" plus haut dans cette section : onglet
relais réel + vraie session Supabase de test, `chrome.tabs`/`chrome.scripting` mockés avec un
résultat d'extraction canné pour l'état formulaire) — pas une page de prévisualisation générique,
le vrai `popup.html`/`popup.js` du dossier `extension/`. Capturer au moins ces 3 états, chacun en
image séparée :
   - État "non connecté" (invitation à se connecter sur kdovie.com).
   - État formulaire rempli (aperçu titre/prix/image éditable + sélecteur de liste) — utiliser un
     produit de démonstration réaliste (ex. un des exemples déjà testés : Echo Dot, aspirateur
     robot) plutôt qu'un lorem ipsum, pour que la capture soit présentable publiquement.
   - État succès ("Cadeau ajouté à votre liste" + lien "Voir dans Kdovie").
   Exporter ces 3 images en PNG dans un dossier temporaire, puis les livrer à l'utilisateur (ex.
   via l'outil de partage de fichiers habituel de la session) — compte de test supprimé ensuite
   comme d'habitude, ne rien laisser en base.

**Pas à faire dans ce brief** (déjà en place ou hors périmètre) : les icônes 16/48/128 existent
déjà (`extension/icons/`, rendues depuis le SVG canonique du logo) — aucun travail supplémentaire
dessus. Le texte de la fiche produit (titre, description courte/longue, catégorie) a été rédigé
côté Cowork et communiqué directement à l'utilisateur — pas à régénérer ici, sauf si l'utilisateur
demande un ajustement.

**Statut : les deux tâches faites le 7 septembre 2026.**
1. Nouvelle section 5 « L'extension navigateur Kdovie » dans
   `app/politique-de-confidentialite/page.tsx` (renumérotation 5→8, référence « section 6 »
   corrigée dans la section 2, date de mise à jour au 7 septembre). Texte : lecture de la page
   active au clic uniquement, envoi limité à titre/prix/image/URL + liste choisie, à l'initiative
   explicite de l'organisateur, rien à des tiers. Commité sur `dev`, **mergé sur `main` et déployé
   par l'utilisateur avant le 7 septembre 2026 au soir** — `kdovie.com/politique-de-confidentialite`
   reflète donc bien ce paragraphe au moment du dépôt de la fiche (condition levée).
2. 3 captures 1280×800 PNG livrées à l'utilisateur (non connecté / formulaire pré-rempli avec un
   aspirateur robot / succès), générées depuis le **vrai** `extension/popup.html` + `popup.js`
   servi en local, `chrome.*` entièrement mocké (résultats cannés, **aucune requête réseau, aucune
   donnée en base** — pas de compte de test nécessaire avec l'approche mock). Script :
   `scratchpad/capture-popup.py` (jetable, pas commité).

**Soumission réelle déposée par l'utilisateur (7 septembre 2026)** : fiche produit (Store listing)
et onglet Privacy practices renseignés dans le Developer Dashboard (justifications de permissions
`activeTab`/`scripting`/`host_permissions`, déclaration de données "Website content" uniquement,
3 certifications cochées — voir échange Cowork du même jour), URL de politique de confidentialité
pointant vers la version à jour en prod, package ZIP final (`content/`, `icons/`, `manifest.json`,
`popup.css/html/js` à la racine de l'archive) déposé. Le formulaire demandait aussi un compte de
test pour la revue (l'auth Kdovie étant par lien magique, sans mot de passe classique) — résolu en
fournissant l'accès à une boîte mail jetable dédiée (email + mot de passe de cette boîte, jamais un
mot de passe Kdovie) accompagné d'instructions pas à pas pour récupérer le lien de connexion et
tester l'ajout d'un cadeau via l'extension. **Soumission confirmée envoyée par l'utilisateur (7
septembre 2026), en attente de la revue Google** — délai habituel de quelques jours à ~2 semaines
pour une première soumission, rien à faire côté Kdovie en attendant sauf répondre si Google demande
une clarification. Penser à révoquer/changer le mot de passe de la boîte mail jetable une fois la
revue terminée.

**Extension publiée sur le Chrome Web Store (3 décembre 2026)** : fiche « Kdovie — Ajouter un cadeau
à une liste », `https://chromewebstore.google.com/detail/emjbmemenhebfhnkofooicangehenoem`.
Renseignée dans `lib/extensions.ts` (`STORES_EXTENSION`, + `URL_EXTENSION_CHROME`) : la page
`/extension` et la section d'accueil affichent « Ajouter à Chrome » (Edge/Firefox/Safari toujours
« Bientôt »), mention passée à « Disponible sur le Chrome Web Store, pour ordinateur ». Nouvel encart
à droite du bloc « Ajouter un cadeau » (`AjouterArticleForm`, page de gestion d'une liste) : logo,
« Plus rapide : l'extension Chrome », bouton « Ajouter à Chrome » (lien direct vers la fiche) et
« En savoir plus » (`/extension`). Affiché à partir de `lg` seulement (une extension ne s'installe
pas sur mobile). **Depuis le 3 décembre 2026, uniquement sur Google Chrome** (décision utilisateur) :
`estGoogleChrome` (`lib/navigateur.ts`, `navigator.userAgentData.brands` avec repli sur le user agent,
exclut Edge, Opera, Brave, Samsung Internet, Vivaldi), lu via `useSyncExternalStore` (faux au rendu
serveur, pas de décalage d'hydratation). Ailleurs, le formulaire reprend toute la largeur.

### Extension pour Microsoft Edge (greenlightée le 6 septembre 2026)

Edge tourne sur Chromium et supporte Manifest V3 nativement — **aucun portage de code
nécessaire**, le même paquet que celui soumis à Chrome fonctionne tel quel.

- **Nouveau compte développeur Microsoft Partner Center** : frais unique (de l'ordre de 19 $,
  pas d'abonnement récurrent contrairement à Apple ci-dessous) — à créer par l'utilisateur, comme
  tous les comptes tiers du projet.
- **Soumission** : le même zip que celui déposé sur le Chrome Web Store (`extension-chrome/dist/`
  empaqueté), déposé sur le Microsoft Edge Add-ons store — fiche produit séparée (Microsoft ne
  reprend pas automatiquement la fiche Chrome), mais icônes/captures/texte de confidentialité
  réutilisés à l'identique.
- **Aucun code spécifique à écrire** : uniquement une démarche de soumission côté utilisateur, une
  fois l'extension Chrome validée et stable en usage réel — pas de chantier de développement à
  part pour Edge.

### Extension pour Safari (greenlightée le 6 septembre 2026)

Contrairement à Edge, Safari nécessite un vrai portage — Apple n'accepte pas un paquet Manifest V3
brut :

- **Conversion via l'outil officiel Apple** `safari-web-extension-converter` (CLI fournie avec
  Xcode) : enveloppe le code JS/HTML/CSS existant dans un vrai projet Xcode, qui génère une petite
  app conteneur macOS + l'extension elle-même. Nécessite un Mac avec Xcode — à faire sur la
  machine de l'utilisateur, pas dans l'environnement Claude Code habituel.
- **Compte Apple Developer Program** : 99 $/an, récurrent (contrairement au frais unique
  Chrome/Microsoft) — décision déjà actée que l'utilisateur est prêt à payer.
- **Publication** : via l'App Store (Mac App Store), revue Apple classique (délais variables,
  plus lents que Chrome/Edge). Alternative possible : distribution directe signée/notariée hors
  App Store (permis depuis Safari 14+), mais plus contraignante à maintenir (mises à jour
  manuelles côté utilisateur) — à trancher au moment de la publication, pas figé ici.
- **Adaptations attendues à l'implémentation, pas à supposer réglées d'avance** :
  - Le manifest et le popup doivent être adaptés au format attendu par le convertisseur (quelques
    différences de structure vs Chrome). L'API WebExtensions est largement compatible depuis
    Safari 15/16+, mais `chrome.scripting`/`chrome.tabs` (utilisées par le popup et l'onglet
    relais, voir "Bug confirmé en conditions réelles : session non détectée" plus haut) sont à
    revérifier une par une, pas supposées identiques sans test réel.
  - **L'onglet relais (contournement `SameSite=Lax`) est à revalider spécifiquement sous Safari** :
    Safari a ses propres règles de cookies inter-site (ITP, Intelligent Tracking Prevention),
    historiquement plus strictes que Chrome — ne pas supposer que le même mécanisme fonctionne à
    l'identique sans un test réel dans Safari.
- Icônes/captures d'écran/politique de confidentialité réutilisés tels quels (voir Chrome
  Web Store ci-dessus).

### Hors périmètre pour cette tâche

- Firefox (API WebExtensions différentes, pas demandé par l'utilisateur — à reconsidérer
  séparément si besoin un jour).
- Connexion depuis l'extension elle-même (l'organisateur doit être déjà connecté sur le site).
- Menu contextuel clic-droit ("Ajouter à ma liste Kdovie") — seule l'icône de la barre d'outils
  pour cette première version, à étendre plus tard si utile.
- Traçabilité "ajouté via extension vs via le site" — pas de colonne dédiée pour l'instant, pas
  nécessaire au fonctionnement.
- Gestion du compte Stripe/mode/cotisation depuis l'extension — l'ajout d'article seul, le reste
  de la gestion (mode, prix, description) reste sur `/compte/evenements/[slug]` comme aujourd'hui.

### Definition of done

- Extension installable en local (mode développeur) qui extrait correctement titre/prix/image sur
  un échantillon d'URLs réelles couvrant au moins les cas documentés comme problématiques côté
  serveur : Décathlon, Fnac, Sephora, Maisons du Monde (voir "Fiabilisation du scraping
  multi-marchands") — le point qui justifie ce chantier.
- Popup affichant la session (connecté/non connecté), le sélecteur de listes, l'aperçu éditable,
  et la confirmation d'ajout.
- Article bien créé sur la bonne liste, visible immédiatement sur `/compte/evenements/[slug]` et
  `/liste/[slug]`, en tête de liste (même comportement que `createGiftItem` aujourd'hui).
- `npx tsc --noEmit`, `npm run lint`, `npm run build` propres côté app Next.js ; l'extension
  elle-même testée manuellement (pas de build Next.js à vérifier pour son propre code).

**Statut : implémentation initiale faite et testée dans la mesure du possible (5 septembre 2026),
reste le test en conditions réelles (vrai Chrome) avant publication.**

- **`lib/create-gift-item.ts`** (nouveau) : cœur partagé (`createGiftItemCore`) — calcul de
  `position` + insertion, factorisé depuis `createGiftItem`
  (`app/compte/evenements/[slug]/gift-item-actions.ts`, désormais un simple wrapper formulaire
  autour de ce cœur). `lib/cors.ts` (nouveau) : en-têtes CORS ciblés sur une origine
  `chrome-extension://` précise (jamais de wildcard), utilisés par les deux nouvelles routes.
- **`app/api/extension/me/route.ts`** et **`app/api/extension/gift-items/route.ts`** : implémentées
  exactement comme cadré — session via le client Supabase cookie-based habituel (pas
  `service_role`), vérification explicite `organizer_id = user.id` sur la liste ciblée dans la
  route d'ajout (défense en profondeur en plus de la policy RLS `gift_items_insert_own_event`).
- **`extension/`** (nouveau dossier, hors de l'app Next.js — pas de build) : `manifest.json`
  (`activeTab` + `scripting`, `host_permissions` limité à `https://kdovie.com/*`, pas de
  `background`/service worker — le popup fait tout lui-même le temps de son ouverture), icônes
  16/48/128 rendues depuis le SVG canonique du logo, `popup.html`/`.css`/`.js`,
  `content/extract.js` (extraction DOM native, même ordre de priorité que
  `lib/scrape-article.ts` mais implémentation distincte comme demandé — fonction unique
  entièrement autonome, toutes les fonctions utilitaires imbriquées dedans, requis pour
  l'injection via `chrome.scripting.executeScript({ func })`). `extension/README.md` : instructions
  d'installation en mode développeur + détail de ce qui a été vérifié.
- **Bug de production sans rapport découvert en testant, corrigé le jour même** :
  `gift_items.source_url` avait toujours sa contrainte `not null` d'origine sur prod — **la
  migration `0007_gift_items_source_url_optional.sql` n'avait jamais été appliquée**, malgré ce que
  laissait penser sa mention dans l'historique de ce fichier ("appliquée depuis" écrit à tort avant
  cette découverte, voir "État des migrations Supabase — historique non fiable"). Concrètement :
  **l'onglet "Saisie manuelle" du formulaire "Ajouter un cadeau" était cassé en prod** (`source_url`
  vide → violation de contrainte). **Appliquée par l'utilisateur le 5 septembre 2026 sur dev et
  prod**, re-vérifiée (insert de test sans `source_url` échoue désormais sur la FK, plus sur la
  contrainte `not null`) :
  ```sql
  alter table public.gift_items alter column source_url drop not null;
  ```
- **Testé, sans navigateur Chrome réel ni compte Chrome Web Store disponibles ici** (voir
  `extension/README.md` pour le détail complet) :
  - Extraction (`content/extract.js`) : 8 scénarios rejoués contre de vraies fixtures HTML via
    interception réseau Playwright (`location.hostname` = un vrai domaine, dont `amazon.fr`, sans
    toucher au vrai internet) — JSON-LD simple, JSON-LD imbriqué (`mainEntity` + `AggregateOffer`),
    Open Graph, microdonnées, repli Amazon, repli générique sur prix visible (avec exclusion d'un
    prix barré), devise non-EUR détectée → prix abandonné, page sans aucune donnée → tous corrects.
  - Routes API : test de bout en bout avec un **vrai compte Supabase de test** (créé via
    `admin.generateLink`, connecté pour de vrai via `/auth/confirmer` dans un navigateur Playwright,
    supprimé ensuite) — session détectée, liste listée, cadeau créé et vérifié en base, un second
    ajout se place bien en tête, tentative de cibler la liste d'un autre organisateur refusée en
    404 (la défense en profondeur fonctionne, pas seulement la policy RLS), session anonyme bien
    `connecte: false`.
  - Popup (`popup.js`) : machine à états + intégration testées contre les vraies routes API
    (même compte de test), `chrome.tabs`/`chrome.scripting` mockés avec un résultat d'extraction
    canné (extraction déjà validée séparément) — formulaire pré-rempli, ajout réel, lien "Voir dans
    Kdovie" correct.
  - **Extraction sur les 4 sites qui ont motivé ce chantier (Décathlon, Fnac, Sephora, Maisons du
    Monde) : rejouée par l'utilisateur le 7 septembre 2026 via le même harnais synthétique
    (Playwright + fixtures HTML, `location.hostname` réglé sur le vrai domaine) que les 8
    scénarios déjà documentés ci-dessus — ça marche pour l'essentiel** (retour de l'utilisateur,
    sans détail par site à ce stade). **Reste non vérifié : un vrai Chrome + les vrais sites en
    direct** (pas seulement des fixtures HTML les imitant) et toute la partie publication Chrome
    Web Store — ne pas confondre ce test synthétique avec un test en conditions réelles sur
    internet.

### Bug confirmé en conditions réelles : session non détectée par le popup (5 septembre 2026)

L'utilisateur a chargé l'extension en mode développeur (Chrome réel) et confirmé le risque déjà
signalé plus haut : le popup ne détecte pas la session kdovie.com pourtant active. Cause
**confirmée dans le code source de la dépendance**, pas une supposition :

```
node_modules/@supabase/ssr/dist/main/utils/constants.js:  sameSite: "lax",
```

Le cookie de session Supabase Auth de tout le site est en `SameSite=Lax` (défaut de
`@supabase/ssr`, jamais surchargé dans `lib/supabase/server.ts`/`lib/supabase/middleware.ts`). Un
cookie `Lax` n'est jamais envoyé sur un `fetch` cross-site — seulement sur une vraie navigation de
page. Un `fetch()` depuis le popup (origine `chrome-extension://…`) vers `kdovie.com` est
exactement ce cas : le cookie ne part jamais.

**Trois options présentées à l'utilisateur, choix explicite fait avec lui** (sujet touchant la
politique de cookie d'authentification de tout le site — pas tranché seul) :
- A. Assouplir le cookie en `SameSite=None` — le plus simple, mais élargit la surface CSRF de
  **tout le site** pour ce seul usage. Écarté.
- B. Poignée de main via `externally_connectable` (mécanisme Chrome officiel pour un couple
  site+extension) — nécessite qu'une page kdovie.com soit ouverte ou explicitement ouverte pour
  l'appairage.
- **C. Onglet relais invisible (retenu)** : le popup ouvre un onglet **caché**
  (`chrome.tabs.create({ url: 'https://kdovie.com/aide', active: false })`), y exécute le `fetch`
  via `chrome.scripting.executeScript` (donc depuis une vraie page kdovie.com — same-origin, cookie
  intact), récupère le résultat, referme l'onglet. Le popup ne voit jamais le cookie. Aucune
  permission supplémentaire au-delà de ce qui existe déjà (`scripting` + `host_permissions` sur
  kdovie.com suffisent pour `chrome.tabs.create`/`get`/`remove` sur ce domaine précis — pas besoin
  de la permission `tabs`, plus large).

**Implémentation** :
- `extension/popup.js` : `appelerApiKdovie(chemin, options)` remplace les `fetch` directs — ouvre
  l'onglet relais (`PAGE_RELAIS = "https://kdovie.com/aide"`, choisie pour être stable et sans
  redirection quel que soit l'état de connexion, contrairement à `/`), attend son chargement
  complet (`chrome.tabs.onUpdated`), y injecte `requeteDepuisLaPageKdovie` (fonction autonome, même
  contrainte que `content/extract.js`) qui fait le vrai `fetch` en `credentials: "same-origin"`,
  referme l'onglet dans un `finally` (jamais d'onglet fantôme, même en cas d'erreur).
- **`app/api/extension/me`/`gift-items` simplifiées** : plus aucun appel n'est jamais cross-origin
  désormais (tout part de l'onglet relais, same-origin) — `lib/cors.ts` et toute la gestion CORS
  (devenue inutile, potentiellement trompeuse) ont été **retirés**, les routes renvoient
  directement `Response.json(...)`.
- **Testé, mécanisme réel et pas seulement la logique applicative** (contrairement au premier tour
  de tests) : pont `chrome.tabs.create/get/remove` + `chrome.scripting.executeScript` (côté onglet
  relais) vers un vrai second onglet Playwright via `page.expose_function` (API asyncio requise —
  la sync API de Playwright bloque si on rappelle des méthodes Playwright depuis un callback
  `expose_function`, piège rencontré et contourné). Un **vrai** onglet s'ouvre sur kdovie.com
  (localhost, vraie session posée juste avant via `/auth/confirmer`), y exécute un **vrai** `fetch`
  avec la session réelle, se referme — confirmé : session détectée (`connecte: true` + la liste de
  test), cadeau créé et vérifié en base, aucun onglet relais qui traîne après coup. Ce test prouve
  le mécanisme lui-même (pas juste "la logique est correcte si une session existe" comme le premier
  tour de tests) — reste à confirmer qu'un vrai Chrome avec l'extension réellement installée se
  comporte identiquement (aucune raison qu'il en soit autrement, mais pas encore fait).

### Bug confirmé en conditions réelles : tous les états du popup affichés en même temps (5 septembre 2026)

Après le correctif de l'onglet relais, l'utilisateur a retesté dans un vrai Chrome : l'onglet
relais fonctionnait (le mécanisme d'auth marchait), mais **le popup affichait tous ses états à la
fois** — "Un instant…", le message "Connectez-vous"/son bouton, le formulaire, "Cadeau ajouté à
votre liste" (alors que rien n'était encore ajouté), et les deux boutons "Voir dans Kdovie"
(succès) et "Ouvrir Kdovie" (erreur) simultanément.

**Cause confirmée par contrôle négatif** (retirer le correctif reproduit exactement le bug décrit,
remettre le correctif le fait disparaître — pas une supposition) : dans `popup.css`,
`.etat { display: flex; … }` posait `display` sur les mêmes éléments que ceux basculés en `hidden`
par `afficherEtat()` (`popup.js`). Une règle **d'auteur** (celle du CSS du projet) l'emporte
toujours sur la règle de **feuille de style du navigateur** qui donne `display: none` à `[hidden]`
— même à spécificité équivalente, l'origine « auteur » prime sur l'origine « navigateur » dans la
cascade CSS. Résultat : l'attribut `hidden` ne cachait plus rien du tout, sur `.etat` **et** sur
`.apercu-image-vide` (même piège, même correctif nécessaire). La propriété DOM `hidden` elle-même
était pourtant correctement basculée par le JS — **c'est un piège purement visuel/CSS**, invisible
aux tests du tour précédent qui vérifiaient `el.hidden` (correct) plutôt que le `display` réellement
calculé à l'écran.

**Correctif** : une règle unique et prioritaire en tête de `popup.css` —
```css
[hidden] {
  display: none !important;
}
```
— garantit que `hidden` gagne toujours, quelle que soit la règle `display` posée par ailleurs sur
le même élément. Pattern classique (présent dans de nombreux resets CSS), à reproduire à l'identique
si une nouvelle vue est ajoutée au produit avec des sections cachées via `hidden` + une classe qui
pose `display`.

**Testé, avec le bon outil cette fois** : nouveau test (`getComputedStyle(el).display`, pas
`el.hidden`) sur le même harnais (onglet relais réel, vraie session, vrai ajout) — confirme qu'un
seul état est visuellement affiché à la fois côté formulaire et côté succès, et que le repli image
🎁 disparaît bien une fois une vraie image trouvée. **Contrôle négatif effectué** : le test échoue
bien (les 5 états visibles en même temps, reproduisant exactement le rapport utilisateur) quand le
correctif est temporairement retiré, et repasse au vert une fois remis — la couverture du test est
donc confirmée pertinente, pas juste un test qui passerait de toute façon.

## Points d'attention techniques

- Stripe Connect Express : l'onboarding KYC peut prendre plusieurs jours. L'invité peut cotiser même si l'organisateur n'a pas fini sa vérification (statut "en attente"), mais le reversement est bloqué jusqu'à validation. Prévoir un état d'UI "cagnotte en validation".
- Fenêtre de tracking affiliation courte (10 jours chez Fnac par ex.) alors que la liste vit des mois — rafraîchir le lien affilié à chaque consultation plutôt que de générer un lien statique une fois.
- RGPD à traiter dès la conception, pas en rattrapage (données d'invités, adresses, parfois données liées à des mineurs pour les listes de naissance).

## Backlog et statut (au moment de la bascule vers Claude Code)

Terminé : cadrage fonctionnel MVP, naming (Kdovie), identité visuelle, choix des prestataires techniques, wireframes des parcours clés, maquettes UI, scaffold Next.js initial (voir starter fourni). Logo corrigé dans `app/page.tsx` pour correspondre exactement au SVG canonique ci-dessus (deux tentatives précédentes s'en étaient écartées).

## Historique de l'identité visuelle (à ne pas rejouer)

Trois versions du pictogramme ont été essayées avant de se stabiliser sur la version boîte corail / couvercle jaune / ruban crème / nœud vert sauge (celle du SVG canonique ci-dessus) : un rond abstrait, puis une version boîte + ruban + deux cercles en corail/crème uniquement. Les deux ont été explicitement écartées par l'utilisateur. Ne pas y revenir même si elles semblent "plus proches" du cadrage initial — la version actuelle est un choix assumé, pas un oubli.

En cours : statut juridique et conformité paiement (modification des statuts de la société, RC Pro, CGU/CGV dédiées — actions côté utilisateur, pas de dépendance technique bloquante pour coder). Authentification organisateur (lien magique) en place. Modèle de données défini (migration 0002, voir section dédiée ci-dessus) — reste à appliquer et à construire l'app dessus.

Création de liste par gabarit terminée (dashboard, formulaire de création, page de gestion par événement — voir section Routes ci-dessus).

Ajout d'article multi-boutique terminé (scraping, formulaire d'ajout, sélecteur de mode, page publique `/liste/[slug]` en lecture seule).

Réservation d'article par un invité terminée (bouton conditionnel, formulaire invité, synchronisation temps réel). Migration `0003_gift_items_realtime.sql` (ajout de `gift_items` à la publication `supabase_realtime`) écrite ; **appliquée depuis** — la synchronisation temps réel fonctionne en production depuis des semaines, ce qui n'est possible que si cette migration est en place (voir "État des migrations Supabase — historique non fiable" plus bas, qui ne couvre explicitement que `0009` → `0023` mais confirme que ce genre de mention ancienne ne reflète plus l'état réel).

Recadrage produit du 16 août 2026 : le type d'événement est devenu optionnel sur une liste (voir section "Recadrage" ci-dessus) — migration `0004_events_type_optional.sql` écrite (à appliquer manuellement via le SQL Editor Supabase, comme `0003`), `NouvelEvenementForm` et les fallbacks `eventTypeIcon`/`eventTypeLabel` mis à jour.

Nouvelle notion du 16 août 2026 : statut brouillon/ouverte par liste (voir section "Statut de liste" ci-dessus) — migration `0005_events_status.sql` écrite (à appliquer manuellement via le SQL Editor Supabase, comme `0003` et `0004`), bouton réversible "Ouvrir ma liste aux invités" sur la page de gestion, gating du contenu sur `/liste/[slug]` et badges de statut sur le dashboard et la page de gestion développés.

Tableau de bord `/compte` refait depuis la maquette Claude Design `Compte.dc.html` : statistiques du compte, cartes de mise en avant (ajout rapide de cadeau, liste simple), cartes d'événement avec barre de progression et encart cagnotte, fil d'activité (réservations et cotisations récentes). La création d'événement reste sur sa page dédiée `/compte/evenements/nouveau` (pas de formulaire inline dupliqué sur le dashboard, conformément aux routes déjà actées).

Page "Mon compte" du 16 août 2026 : route `/compte/profil` développée (voir section "Page 'Mon compte'" ci-dessus) — pseudo éditable (`profiles.display_name`), email en lecture seule, déconnexion. Le bloc "Mon compte" du dashboard est maintenant un lien vers cette page.

Page publique `/liste/[slug]` refaite depuis la maquette Claude Design `Liste publique.dc.html` : bannière d'en-tête avec compteur de cadeaux encore libres (mis à jour en temps réel), grille de cartes (image ou pastille de couleur, badge disponible/réservé/en cagnotte, barre de progression pour les cagnottes), réservation via une modale (au lieu du formulaire inline précédent — `ReservationBlock` supprimé, sa logique fusionnée dans `ListePubliqueClient`), page "liste introuvable" dédiée (`not-found.tsx` du segment, remplace la 404 générique de Next.js) pour un slug inexistant, états dédiés "pas encore ouverte" et "encore vide". Point laissé de côté à l'époque : la maquette affiche le pseudo de l'organisateur dans la ligne meta ("liste de tlachat") — non repris alors, faute de policy RLS publique sur `profiles`. Tranché le 17 août 2026 (voir section "Pseudo public sur la page liste" ci-dessus) : à implémenter.

Page de gestion `/compte/evenements/[slug]` refaite depuis la maquette Claude Design `Gestion liste.dc.html`, et modification/suppression des articles (voir section "Gestion des articles par l'organisateur" ci-dessus) développées en même temps :
- Migration `0006_gift_items_lock_edit_delete.sql` écrite (à appliquer manuellement via le SQL Editor Supabase, comme les précédentes) : étend le trigger `protect_gift_item_mode` pour bloquer aussi title/price_cents/image_url une fois `status != 'disponible'`, et ajoute un trigger `gift_items_protect_delete` équivalent pour le delete.
- Nouvelles actions serveur `updateGiftItem`/`deleteGiftItem`.
- `AjouterArticleForm` réorganisé en deux onglets (Par lien / Saisie manuelle). Mise à jour du 17 août 2026 (décision utilisateur) : le lien produit n'est plus demandé en saisie manuelle — migration `0007_gift_items_source_url_optional.sql` rend `gift_items.source_url` nullable, il reste obligatoire uniquement dans l'onglet "Par lien". Dans l'onglet "Par lien", les champs titre/prix/image/précisions n'apparaissent qu'après avoir cliqué sur "Récupérer le cadeau" (avant, ils étaient visibles d'emblée dans les deux onglets). **Correction du 5 septembre 2026 : contrairement à ce qu'affirmait cette ligne, `0007` n'avait en réalité jamais été appliquée en prod** — découvert en marge du chantier extension navigateur (voir cette section plus bas), qui a besoin d'insérer sans `source_url`. L'onglet "Saisie manuelle" était donc cassé en prod depuis le début, personne ne s'en était rendu compte. **Appliquée par l'utilisateur le jour même sur dev et prod, re-vérifiée.**
- Nouveau composant `GiftItemCard` : lecture / édition / confirmation de suppression, verrouillage en lecture seule avec le nom de l'invité qui a réservé (via `reservations.guest_name`) une fois `status != 'disponible'`. Le sélecteur de mode (`ModeSelect`) reste séparé de l'édition, comme précisé dans le cadrage.
- Point laissé de côté délibérément : le bouton "Réglages de la liste" de la maquette n'a pas de comportement défini (ni dans le mock, ni ailleurs dans le produit) — non repris.

Maquette `Gestion liste.dc.html` mise à jour le 16 août 2026 : la maquette a évolué pour intégrer le statut brouillon/ouverte dans une carte "visibilité" dédiée avec QR code (via `api.qrserver.com`, service tiers, cohérent avec l'esprit MVP plutôt que d'ajouter une dépendance de génération de QR code) — nouveau composant `VisibiliteListe` qui remplace `CopierLienButton`/`ToggleStatutButton` sur cette page (`ToggleStatutButton` supprimé, `CopierLienButton` reste utilisé sur le dashboard `/compte`). Le badge de statut brut a été retiré de la bannière : la carte de visibilité, plus explicite (pastille de couleur, texte, QR grisé en brouillon), en tient lieu. Bouton de fermeture renommé "Refermer la liste" (au lieu de "Repasser en brouillon"), reste la même action réversible actée dans "Statut de liste".

Maquette `Gestion liste.dc.html` mise à jour une seconde fois le 16 août 2026, avec plusieurs nouveautés développées dans la foulée :
- **Édition de l'événement** (nom, type, date) directement depuis la page de gestion — nouveau composant `EnTeteListe` (lecture/édition) et action serveur `updateEvent`. Ne redéfinit rien de l'existant : mêmes règles que la création (type facultatif, date facultative), RLS `events_update_own` déjà en place.
- **Champ "précisions" sur un cadeau** (taille, couleur, modèle…), affiché aux côtés du prix et éditable avec le reste. Utilise la colonne `gift_items.description`, déjà présente depuis la migration 0002 mais jamais exploitée jusqu'ici — aucune nouvelle migration nécessaire pour ce champ. La migration `0006` a été complétée pour verrouiller aussi `description` une fois l'article verrouillé, cohérent avec title/price/image. **Note du 7 septembre 2026 : `0006` n'avait en réalité jamais été appliquée en prod** (constaté par `supabase db dump` pendant la réconciliation des migrations) — appliquée depuis, avec `0026` qui ajuste `protect_gift_item_delete` pour ne pas bloquer le hard-delete admin en cascade. Voir "Fiabiliser l'état des migrations Supabase" plus bas.
- **Nom du réservataire flouté par défaut**, révélable d'un clic (garde un peu de surprise pour l'organisateur lui-même). Pour les cagnottes, pas de noms de contributeurs affichés : cette donnée n'existe pas encore (tâche #18 pas construite).
- **Montant de cagnotte affiché en euros réels** ("816,00 € sur 1 200,00 €") plutôt qu'en pourcentage seul.
- **Panneau "Inviter mes proches"** (chips d'e-mails, message personnalisable, bouton Envoyer) : implémenté visuellement à l'identique de la maquette, mais **sans envoi réel** — décision explicite de l'utilisateur (aucune intégration Resend n'existe encore dans le projet, et faire croire à un envoi qui n'a pas lieu aurait été trompeur). L'état "Invitation envoyée" est purement local/optimiste. À câbler pour de vrai quand l'envoi transactionnel sera cadré.
- Libellé de la nav "Mes événements" → "Voir toutes mes listes" ; badge verrouillé "Lecture seule" → "Non modifiable".

Pseudo public sur la page liste du 17 août 2026 (voir section dédiée ci-dessus) : migration `0008_profiles_public_display_name.sql` écrite — accès `anon` à `profiles` restreint aux colonnes `id`/`display_name` uniquement (revoke + grant colonne, pas juste une policy RLS), policy `profiles_select_public_display_name`. `/liste/[slug]` affiche désormais "liste de {pseudo}" dans la ligne meta quand le pseudo est renseigné, rien sinon. **Statut réel, contrairement aux autres migrations de cette liste historique : `0008` semble n'avoir jamais été appliquée en prod**, constaté début septembre en diagnostiquant un bug sans rapport (voir "Fondations SEO" > bug prénom, et "État des migrations Supabase — historique non fiable" plus bas) — sans conséquence pratique aujourd'hui puisque `display_name` n'est plus lu nulle part côté public (remplacé par `first_name` via la migration `0021`/`0023`).

Problème constaté en usage réel le 17 août 2026 : beaucoup de sites marchands bloquent les requêtes de scraping venant des IP Vercel/AWS (protection Cloudflare et consorts).

Piste Hostinger tentée puis abandonnée (voir section "Relais de scraping via Hostinger — abandonné" ci-dessus) : le sous-projet `scrape-relay/` avait été écrit et testé de bout en bout, mais l'offre Hostinger de l'utilisateur (Unlimited Web Hosting) ne supporte pas l'hébergement Node.js — confirmé via la doc officielle Hostinger, seuls Business Web Hosting et les paliers Cloud/VPS le permettent. Plutôt que de faire monter l'utilisateur en gamme, décision de passer directement à un service tiers. Code du relais retiré du repo (`scrape-relay/` supprimé, exclusion eslint retirée).

Service de scraping tiers ScrapingAnt développé, testé de bout en bout et opérationnel en production (voir section "Service de scraping tiers — ScrapingAnt" ci-dessus) :
- `app/compte/evenements/[slug]/scrape-action.ts` : tente ScrapingAnt en premier (`GET https://api.scrapingant.com/v2/general`, `browser=false`, avec une nouvelle tentative automatique sur une réponse 423 — ScrapingAnt recommande lui-même de réessayer dans ce cas) si `SCRAPINGANT_API_KEY` est définie, retombe sur le fetch direct (comportement historique) si la clé n'est pas configurée ou que l'appel échoue.
- `SCRAPINGANT_API_KEY` posée dans les variables d'environnement Vercel le 17 août 2026 — confirmé fonctionnel en production via les logs `[scrape]`.
- Testé avec la vraie clé sur des cas réels : succès sur Conforama (titre/prix/image extraits), échec ponctuel puis succès au réessai suivant sur ce même site. Sur l'ASIN Amazon testé tout au long de cette session, ScrapingAnt tombe souvent sur la page de vérification "cliquez pour continuer vos achats" — Amazon protège apparemment cet article précis plus agressivement que la moyenne.

**Escalade vers `browser=true` + `proxy_type=residential` tentée puis retirée (17 août 2026).** Implémentée et testée de bout en bout (paramètres confirmés via la doc ScrapingAnt et le client JS officiel, coût confirmé à 125 crédits/requête) : elle améliorait bien le taux de réussite sur Amazon, mais au prix d'une latence jugée inacceptable par l'utilisateur en usage réel (rendu navigateur + routage résidentiel prend naturellement 9 à 25 secondes, contre le quasi-instantané attendu). **Retirée sur retour explicite de l'utilisateur** ("beaucoup trop lent... presque instantané") — `git revert` propre du commit correspondant. Ne pas réintroduire une escalade de ce type sans repenser l'UX (par exemple : hors du chemin critique du formulaire, en tâche de fond avec notification, plutôt qu'un blocage synchrone de "Récupérer le cadeau"). L'app reste donc sur le seul mode simple (`browser=false`, quasi instantané) + repli direct, avec le compromis assumé : moins fiable sur les sites très protégés type Amazon, mais rapide partout.

Nettoyage de l'URL avant scraping (17 août 2026, retour d'usage de l'utilisateur) : `scrapeArticleUrl` retire les paramètres de requête (`?...`) et le fragment (`#...`) de l'URL produit avant de tenter le scraping (ScrapingAnt puis fetch direct) — une URL "propre" (juste le chemin) scrape sensiblement mieux en pratique, sans doute parce que les paramètres de tracking/session/affiliation rendent la page plus suspecte aux yeux des protections anti-bot. L'URL d'origine (avec ses paramètres) reste ce qui est enregistré comme `source_url` du cadeau — seule celle utilisée pour la requête de scraping est nettoyée, le lien conservé pour les invités et la future génération de lien d'affilié (tâche #19) n'est pas modifié. Vérifié par test isolé (mécanique de nettoyage) et de bout en bout (Conforama, avec des `utm_*`/`sessionid` ajoutés à l'URL).

Spinner de chargement (17-18 août 2026, voir section "Identité visuelle" ci-dessus) : import de la maquette Claude Design "Logo animé.dc.html", nouveau composant `components/ui/KdovieSpinner.tsx`, posé sur les 8 boutons à état d'attente de l'app. Retouché deux fois sur retour d'usage (agrandi via `scale` sur le SVG interne, sans agrandir la boîte prise en compte par la mise en page du bouton parent — actuellement `scale-[2]`).

Cagnotte Stripe Connect développée de bout en bout (tâche #18, 18 août 2026) :
- Migration `0009_events_fee_mode.sql` (colonne `events.fee_mode`, défaut `frais_en_sus`) et `0010_organizer_stripe_accounts_public_status.sql` (ouvre la colonne `payouts_enabled` — uniquement elle, pas `stripe_account_id`/`organizer_id` — à `anon`, pour l'état "cagnotte en validation" côté invité) écrites ; **`0009` confirmée appliquée dev + prod** (voir "État des migrations Supabase — historique non fiable" plus bas, qui couvre `0009` → `0023`).
- Onboarding Stripe Connect Express sur `/compte/profil` (`StripeStatusCard`, action serveur `startStripeOnboarding`) : crée le compte connecté au premier clic, redirige vers l'Account Link hébergé, statut (non connecté / en attente / actif) rafraîchi en direct côté serveur tant que `payouts_enabled` n'est pas vrai en base.
- Formulaire de cotisation invité sur `/liste/[slug]` (`ContributionModal`) : montant libre ou suggéré, détail des frais affiché en direct selon `fee_mode` de l'événement (formule exacte de la section "Cagnotte et frais" ci-dessus, dans `lib/fee-calculation.ts`, partagée client/serveur). "Je réserve" et "Je cotise" peuvent maintenant coexister sur un même article en mode `auto` (le premier geste d'un invité verrouille toujours le mode, cohérent avec la règle de gestion actée). **Paiement via Stripe Checkout** (page de paiement hébergée par Stripe, redirection complète — voir paragraphe dédié plus bas, ce point a changé depuis la première implémentation).
- `transfer_data.destination` **+ `on_behalf_of`** vers le compte Connect de l'organisateur, et `application_fee_amount` posés côté serveur (`app/liste/[slug]/contribution-actions.ts`). **Correction du 19 août 2026, voir section "Bug frais Stripe absorbés par Kdovie" plus bas : l'hypothèse initiale ci-dessous était fausse.** ~~le `on_behalf_of` est nécessaire pour que les frais de traitement Stripe soient portés par l'organisateur et non par la plateforme (sinon Stripe les prélève par défaut sur le solde de la plateforme, ce qui contredirait "les frais Stripe ne sont pas absorbés par Kdovie").~~ En réalité, pour une **destination charge** (celle utilisée ici, via `transfer_data.destination`), Stripe prélève toujours ses propres frais de traitement sur le solde de la **plateforme**, quel que soit le réglage de `on_behalf_of` — confirmé par la documentation Stripe officielle (`docs.stripe.com/connect/charges`). `on_behalf_of` ne change que le pays de règlement, le relevé bancaire affiché et le délai de versement ; il ne bascule jamais la charge des frais Stripe vers le compte connecté pour ce type de charge (seules les **direct charges** permettent ce choix).
- Webhook `app/api/webhooks/stripe/route.ts` : vérifie la signature (corps brut, `STRIPE_WEBHOOK_SECRET`), appelle `confirm_contribution` via `service_role` sur l'événement `checkout.session.completed` (voir paragraphe dédié plus bas — ce n'est plus `payment_intent.succeeded`, changé depuis la première implémentation). Échec de la RPC (ex. article verrouillé en réservation directe par un autre invité entre-temps) loggé plutôt qu'avalé silencieusement, pour un traitement manuel du cas rare où l'argent a déjà transité côté Stripe sans confirmation côté app.
- État "cagnotte en validation" : badge sur la carte d'article (page publique) et message dans le formulaire de cotisation quand le compte Stripe de l'organisateur n'est pas encore vérifié — la cotisation reste possible, seul le reversement est différé.
- Testé en clés de test Stripe à chaque étape (appels réels à l'API : création de compte Connect Express, génération d'Account Link, création de PaymentIntent avec `on_behalf_of`/`transfer_data`, signature de webhook via `Stripe.webhooks.generateTestHeaderString`) et visuellement (rendu du formulaire de cotisation dans ses trois états). Reste à tester en conditions réelles une fois les migrations `0009`/`0010` appliquées et `STRIPE_WEBHOOK_SECRET` créé côté utilisateur (endpoint Stripe Dashboard > Developers > Webhooks, ou `stripe listen` en local) — variable ajoutée vide dans `.env.local`, comme `RESEND_API_KEY`.

Onboarding Stripe Connect affiné après premiers tests en conditions réelles (18 août 2026) : l'utilisateur a testé le parcours organisateur et remonté que l'onboarding posait des questions orientées "entreprise" malgré des organisateurs tous particuliers. Deux correctifs dans `startStripeOnboarding` (`app/compte/profil/stripe-actions.ts`) :
- `business_type: "individual"` à la création du compte — évite l'écran de choix "particulier / entreprise" (sans ce champ, un compte de test créé pendant le diagnostic s'est retrouvé classé `company`, probablement par reconnaissance de la session Stripe du navigateur de l'utilisateur, déjà connectée à son compte entreprise réel).
- `business_profile` prérempli à la création (Stripe exige ce profil même pour un `individual`, sinon l'onboarding le redemande à l'écran) :
  - `mcc: "7299"` ("Services divers"). Code choisi après consultation de la liste officielle Stripe (docs.stripe.com/connect/setting-mcc) : le seul code explicitement lié au financement participatif est `8398` ("Charitable and Social Service Organizations - Fundraising"), écarté car il implique un statut d'organisme caritatif que les organisateurs Kdovie n'ont pas — risque d'être corrigé d'office par les contrôles de cohérence de Stripe ("Stripe doit vérifier que le MCC défini manuellement correspond bien au secteur d'activité du compte connecté"). `7299` est générique et honnête, un seul code suffit puisque tous les organisateurs ont la même activité (recevoir des cotisations cadeaux entre particuliers).
  - `url` : la liste publique de l'organisateur (`/liste/[slug]` de son événement le plus ancien) s'il en a déjà créé une, sinon le site Kdovie en repli — un particulier n'a pas de site pro à fournir.
  - `product_description` : "Cagnotte cadeau pour un événement personnel (naissance, mariage, anniversaire, etc.)".
- Testé à chaque correctif par appel réel à l'API Stripe (compte de test créé puis supprimé, `business_type`/`mcc`/`url` vérifiés sur la réponse). Deux comptes de test bloqués créés pendant le diagnostic (dont un classé `company` par erreur) supprimés côté Stripe et en base (`organizer_stripe_accounts`) pour repartir propre.

Paiement de la cotisation basculé sur Stripe Checkout (18 août 2026, retour d'usage de l'utilisateur après test du parcours invité) : trois changements dans le même mouvement.
- **Détail des frais simplifié** : le tableau "Détails" de `ContributionModal` garde deux lignes distinctes ("Frais bancaires (Stripe)" et "Frais de traitement Kdovie"), mais sans afficher le taux "(1 %)" entre parenthèses sur la seconde.
- **Carte bancaire uniquement** : `payment_method_types: ["card"]` explicite à la création du paiement — Klarna/Bancontact/etc. (proposés par défaut par Stripe sans ce réglage) ne sont plus offerts. PayPal à ajouter plus tard, pas construit maintenant.
- **Paiement sur une page Stripe séparée** plutôt qu'un Payment Element embarqué dans la modale Kdovie : l'invité ne saisit jamais son numéro de carte sur kdovie.com, ce qui rassure davantage. `contribution-actions.ts` crée une Stripe Checkout Session (`mode: "payment"`) au lieu d'un `PaymentIntent` brut ; le guest est redirigé (`window.location.assign`) vers `session.url`, puis revient sur `/liste/[slug]?cotisation=succes` ou `?cotisation=annulee` (au lieu du paramètre `redirect_status` propre à Payment Element). `@stripe/stripe-js` et `@stripe/react-stripe-js` retirés du projet, plus utilisés.
- **Piège découvert en testant contre les vraies données** : `session.payment_intent` est toujours `null` juste après `stripe.checkout.sessions.create()` — Stripe ne crée le PaymentIntent d'une Checkout Session qu'au moment où elle est réellement utilisée par l'invité, pas à sa création. Le code s'appuyait dessus pour corréler la ligne `contributions` au paiement, ce qui cassait systématiquement ("Impossible de préparer le paiement"). Corrigé : la ligne `contributions` est désormais insérée *avant* la création de la session, et son `id` sert de `client_reference_id` Stripe pour la retrouver côté webhook — `stripe_payment_intent_id` n'est renseigné qu'a posteriori, une fois l'événement reçu, pour la traçabilité. Le webhook écoute donc `checkout.session.completed` (et non plus `payment_intent.succeeded`) et filtre sur `payment_status === "paid"`.
- **Action manuelle requise côté Stripe Dashboard** : le endpoint webhook déjà créé par l'utilisateur écoutait `payment_intent.succeeded` — à reconfigurer pour écouter `checkout.session.completed` à la place, sans quoi Stripe n'envoie jamais l'événement attendu par le code actuel.
- Testé de bout en bout contre les vraies données de l'utilisateur : Checkout Session créée avec un compte Connect actif réel, événement `checkout.session.completed` signé (`Stripe.webhooks.generateTestHeaderString`) envoyé au webhook local avec une contribution de test insérée en base — `confirm_contribution` appelée avec succès (statut "succeeded", article verrouillé en "cagnotte", `funded_amount_cents` incrémenté), puis état restauré à l'identique pour ne pas polluer les données de test de l'utilisateur.

Ajustements listes publique et gestion développés (18 août 2026, voir sections dédiées ci-dessus pour le détail du cadrage) :
- Migration `0011_gift_items_is_priority.sql` (colonne `gift_items.is_priority`, non verrouillée par le trigger existant) et `0012_guest_name_optional.sql` (`reservations.guest_name`/`contributions.guest_name` deviennent nullable) écrites ; **confirmées appliquées dev + prod depuis** (voir "État des migrations Supabase — historique non fiable" plus bas, plage `0009` → `0023`).
- `lib/gift-item-sort.ts` : logique de tri partagée (groupes 1 à 5 + sous-groupe prioritaires non terminés en tête), utilisée à l'identique sur `/liste/[slug]` (`ListePubliqueClient`) et `/compte/evenements/[slug]` (page de gestion) — `estAttenue`/`estTermine` exportées aussi pour le fond blanc/atténué des cartes.
- Étoile de mise en avant sur `GiftItemCard` (nouvelle action serveur `updateGiftItemPriority`, jamais bloquée par le verrouillage), invisible côté invité.
- Montant réel de cagnotte ("150,00 € sur 300,00 €") sur la page publique, cohérent avec la gestion. Floutage des contributeurs (gestion uniquement) sur le même modèle que le réservataire, gère le pluriel ("a" / "ont cotisé"). Titre cliquable vers `source_url` sur les deux pages. Lien "Aller l'acheter" après confirmation de réservation, si `source_url` renseignée.
- Prénom/nom devient facultatif (réservation et cotisation) : validation retirée côté client et serveur, `"Anonyme"` affiché partout où un nom serait montré (y compris fil d'activité du dashboard) une fois vide.
- Fils d'ariane "← Retour à ..." retirés de `/compte/profil`, `/compte/evenements/[slug]` et `/compte/evenements/nouveau`.
- Bloc Stripe Connect renommé "Ma cagnotte" sur `/compte/profil`, texte réécrit sans jargon ("KYC", "Connect Express" bannis).
- Terminologie "liste" plutôt qu'"événement" appliquée aux libellés UI visibles (nav, titres, boutons, formulaires) sur tout le produit — la table `events`, les routes `/compte/evenements/...` et le code restent inchangés. Les mentions du mot "événement" au sens de l'occasion réelle (la fête elle-même, pas l'outil Kdovie) sont volontairement conservées, ex. "cachés jusqu'à l'événement" sur le dashboard, deux réponses de la FAQ d'accueil.
- Vérifié : tri unitairement par script (ordre exact conforme au cadrage sur 8 cas de figure), rendu visuel des deux pages par capture d'écran (Playwright), et le parcours de réservation avec nom vide testé contre un vrai article de la base distante de l'utilisateur — a révélé que l'échec attendu (contrainte `not null` encore active tant que la migration `0012` n'est pas appliquée) remonte proprement une erreur, sans corrompre l'état de l'article (vérifié avant/après).

Suppression d'une liste par l'organisateur développée (18 août 2026, voir section dédiée ci-dessus) :
- Migrations `0014_events_deleted_at.sql` (colonne `events.deleted_at`) et `0015_profiles_is_admin.sql` (colonne `profiles.is_admin`, défaut `false`) écrites ; **confirmées appliquées dev + prod depuis** (voir "État des migrations Supabase — historique non fiable" plus bas, plage `0009` → `0023`). Aucun changement nécessaire à la contrainte unique sur `slug` (posée en 0002) : c'est une contrainte de colonne classique déjà appliquée à toutes les lignes sans distinction de `deleted_at`.
- `SupprimerListeButton` (confirmation en deux temps, même mécanique que la suppression d'un article) posé en bas de `/compte/evenements/[slug]` ; action serveur `deleteEvent` (client authentifié normal, RLS `events_update_own` suffit puisque l'organisateur agit sur sa propre liste) qui pose `deleted_at` et redirige vers `/compte`.
- Filtre `deleted_at is null` ajouté aux requêtes `events` de `/compte` (dashboard) et `/compte/evenements/[slug]` (gestion, une liste supprimée devient inatteignable même par URL directe). Sur `/liste/[slug]`, même filtre : une liste supprimée retombe naturellement sur l'écran "liste introuvable" déjà existant via le `if (!event) notFound()` déjà en place, sans nouvelle branche de code.
- Dashboard super-administrateur sur `/admin` (`lib/admin-auth.ts` : `isCurrentUserAdmin`, re-vérifié à la fois dans `page.tsx` et dans l'action serveur `restoreEvent` — jamais la vérification page seule) : 404 (pas de redirection) pour un compte non-admin, afin de ne rien laisser deviner de cette route. Liste les événements avec `deleted_at` renseigné (tous organisateurs confondus) via le client `service_role`, bouton "Restaurer" (`deleted_at = null`). Aucun moyen de devenir admin depuis l'app — `profiles.is_admin` à activer manuellement en base après application de la migration `0015`.
- Vérifié : build/lint/tsc propres, rendu du bouton de suppression par capture d'écran (état replié et confirmation), accès `/admin` sans session confirmé bloqué en 404. Reste à tester le parcours complet (suppression, restauration) une fois les migrations `0014`/`0015` appliquées et `is_admin` activé pour le compte de l'utilisateur.

Liens d'affiliation développés (tâche #19, 18 août 2026, voir section dédiée ci-dessus) :
- `lib/affiliate-link.ts` : `getAffiliateLink(sourceUrl)`, fonction pure — ajoute/remplace `tag=<AMAZON_ASSOCIATE_TAG>` si le domaine (normalisé sans `www.` via `hostnameFromUrl`) est `amazon.fr`, sinon retourne l'URL inchangée. Repli sans erreur si la variable d'environnement est absente. Variable posée vide dans `.env.local`, comme les précédentes.
- **Piège découvert en implémentant** : appeler `getAffiliateLink` directement dans `ListePubliqueClient` (`"use client"`) provoquait un mismatch d'hydratation React — `AMAZON_ASSOCIATE_TAG` n'existe que côté serveur, absent du bundle navigateur, donc le rendu client recalculait un lien différent (sans tag) du rendu serveur. Corrigé : le calcul se fait exclusivement dans `app/liste/[slug]/page.tsx` (server component), qui enrichit chaque article de `affiliate_url`/`is_affiliate` avant de les transmettre à `ListePubliqueClient` — celui-ci ne fait plus que lire ces champs, jamais recalculer.
- Titre cliquable (`TitreArticle`, nouveau prop `sponsored`) et lien "Aller l'acheter" (état confirmé de la réservation) sur `/liste/[slug]` passent par ces champs ; `rel` passe à `sponsored noopener noreferrer` uniquement quand `is_affiliate` est vrai. Le titre cliquable de `/compte/evenements/[slug]` (gestion, `GiftItemCard`) continue de pointer vers `source_url` brute, aucun changement là.
- Mention de transparence ("lien affilié — Kdovie peut percevoir une commission, sans coût supplémentaire pour vous") affichée à côté du nom du marchand sur la carte, et sous le bouton "Aller l'acheter" dans la modale de confirmation — uniquement quand le lien est effectivement affilié.
- Testé : appels directs de `getAffiliateLink` sur de vraies `source_url` de la base (Amazon avec et sans `tag` déjà présent, but.fr, simplybook.it) — comportement conforme dans tous les cas. Rendu vérifié par capture d'écran avec un tag de test temporaire posé le temps du test puis retiré ; absence de mismatch d'hydratation confirmée (aucune erreur console).

Pages légales développées (18 août 2026, voir section dédiée ci-dessus) : `/mentions-legales`, `/cgu`, `/cgv`, contenu fourni par l'utilisateur (Kbis/statuts pour l'identité de l'éditeur), email de contact `contact@kdovie.com`. `PageLegale` (`components/layout/PageLegale.tsx`) mutualise l'ossature des trois pages ; `LiensLegaux` (`components/layout/LiensLegaux.tsx`) mutualise les trois `<Link>` ajoutés dans les six pieds de page existants (accueil, connexion, dashboard, profil, gestion de liste, liste publique) — pas de refonte plus large des footers, juste l'ajout de ces liens dans chacun, styles inchangés. Politique de confidentialité et médiation de la consommation laissées en placeholders explicites dans les mentions légales (hors périmètre de cette tâche, actions en attente côté utilisateur). CGV volontairement laissée en page "en cours de rédaction". Vérifié par build/lint/tsc propres et capture d'écran.

Page `/compte/evenements/nouveau` restylée (18 août 2026, retour d'usage : n'avait jamais été retouchée depuis le starter, sans pied de page) — en-tête/pied de page désormais alignés sur le reste du produit (logo, nav "Voir toutes mes listes", puce "Mon compte", pied de page avec les liens légaux). `NouvelEvenementForm` refait à l'identique du style des autres formulaires : sélecteur de type en pastilles (même pattern que `EnTeteListe`), champs `rounded-[18px]` cohérents, bouton avec `KdovieSpinner` pendant la création. Aucun changement à l'action serveur `createEvent`, mêmes champs (`type`/`name`/`event_date`/`slug`).

Correctif de robustesse sur `/compte/profil` (19 août 2026) : la page plantait (500) quand le compte Stripe référencé dans `organizer_stripe_accounts` devenait inaccessible (supprimé côté Stripe, accès révoqué...) — `stripe.accounts.retrieve()` n'était pas protégé par un `try/catch`, une exception non rattrapée faisait planter toute la page. Repéré en conditions réelles après un nettoyage de compte de test. Corrigé à deux endroits : `page.tsx` retombe sur le statut "en attente" si l'appel échoue plutôt que de planter ; `startStripeOnboarding` (`stripe-actions.ts`) vérifie désormais que le compte référencé est toujours accessible avant de générer un Account Link dessus, et repart automatiquement sur un compte neuf sinon (upsert plutôt qu'insert sur `organizer_stripe_accounts`, `organizer_id` étant unique). Auto-guérison : plus besoin d'intervenir manuellement en base si ce cas se reproduit.

Petites retouches d'usage sur `/compte` et la gestion de liste (19 août 2026) :
- **Bloc "Cagnotte en cours" retiré** des cartes de liste sur le dashboard `/compte` — retour d'usage de l'utilisateur, calcul associé (`cagnotte`/`cagnottePourcent` dans `evenementsAvecStats`) retiré aussi.
- **Fil d'activité du dashboard flouté** : les noms des invités dans "Dernières nouvelles" (`/compte`) étaient affichés en clair — même traitement révélable-au-clic que le réservataire/les contributeurs sur la page de gestion, porté par un nouveau composant client `FilActivite` (extrait du `page.tsx` server component pour porter l'état local de floutage par ligne).
- **Sélecteur de mode (`ModeSelect`) sur la page de gestion** : corrigé en deux temps sur retour d'usage — d'abord élargi à toute la largeur (mauvaise interprétation), puis remis à sa largeur naturelle mais posé **à côté du prix** sur la même ligne plutôt que sur sa propre ligne pleine largeur en dessous. Intitulés renommés pour plus de clarté : "Automatique" → "Cotisation et Réservation", "Cotisation obligatoire" → "Cotisation uniquement", "Cotisation impossible" → "Réservation uniquement" (`lib/gift-item.ts`, `GIFT_ITEM_MODES` — seuls les libellés changent, les `id` internes `auto`/`cotisation_obligatoire`/`cotisation_impossible` restent inchangés).

À venir, dans l'ordre : tester le parcours complet plus généralement (revue de cohérence sur toutes les pages, voir audit en cours), puis bêta fermée, puis lancement.

## Environnements dev/prod séparés (19 août 2026)

Décision avec l'utilisateur pour se donner un environnement de test avant la bêta, sans risquer les vraies données. Le montage a changé en cours de route (voir "Plan B" plus bas) — ce qui suit décrit l'état final réellement en place, pas la première idée envisagée.

- **Deux bases Supabase distinctes** : le projet Supabase existant reste la prod (celui déjà utilisé partout dans ce fichier), un second projet neuf `kdovie-dev` (ref `hvyinuoebkzghrbcbnqa`, à distinguer du ref de prod `ppsaiaesnvwnkzjisvdr` — cités ici comme simples repères, mots de passe/clés jamais consignés dans ce fichier versionné) reçoit les 18 migrations rejouées depuis le début via `supabase db push --db-url ...`, vérifiées avec `supabase migration list` (`local` = `remote` sur toute la ligne). Vraie isolation, pas de base partagée.
- **Branches** : `main` reste la branche de prod, comportement et réglage Vercel inchangés ("Production Branch" = `main`, comme avant ce chantier). Nouvelle branche `dev` pour le travail en cours, fusionnée dans `main` seulement une fois une fonctionnalité validée.
- **Plan B retenu pour Vercel, après avoir buté sur une limite réelle** : l'idée initiale (basculer la "branche de production" Vercel sur `dev` pour qu'elle hérite du domaine système `kdovie.vercel.app`, et épingler `kdovie.com` sur `main` via un domaine assigné à une branche précise) s'est heurtée à un mur : sur ce projet, l'assignation d'un domaine ne propose que les environnements globaux **Production** ou **Preview** — pas de branche précise — sauf à passer par les **Custom Environments**, une fonctionnalité Pro payante (50 $/mois par tranche de 5 environnements, confirmé dans le dashboard). Décision avec l'utilisateur : pas question de payer pour ça. **`main` reste donc la "Production Branch" Vercel**, comme il l'a toujours été — `kdovie.com` et `kdovie.vercel.app` continuent tous les deux de servir la prod exactement comme avant ce chantier, aucun changement de domaine. La branche `dev` reste une branche "Preview" ordinaire, accessible via son **alias stable** `https://kdovie-git-dev-thierrylachatpros-projects.vercel.app` (généré automatiquement par Vercel pour toute branche, régénéré au même endroit à chaque nouveau commit sur `dev` — pas besoin de le re-chercher).
- **Variables d'environnement** : les 3 variables Supabase (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) existent maintenant en double dans Vercel pour chacune : l'entrée d'origine reste scopée **Production and Preview** avec les vraies valeurs de prod (sert de valeur par défaut pour `main` et pour toute autre branche/PR) ; une seconde entrée, ajoutée via "Add New" (jamais en éditant l'entrée existante — piège rencontré en le faisant : ça **remplace** l'entrée au lieu de la compléter, et prive `main` de toute valeur), scopée **Preview restreint à la branche `dev`**, porte les valeurs de `kdovie-dev`. Vercel fait prévaloir automatiquement la version restreinte à la branche pour les déploiements de `dev`. `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` ont "Sensitive" désactivé (elles sont conçues pour être exposées au navigateur, Vercel bloque sinon avec un message explicite) ; `SUPABASE_SERVICE_ROLE_KEY` garde "Sensitive" activé. **Mise à jour du 31 août 2026** : Stripe suit désormais le même schéma à deux entrées que Supabase (`STRIPE_SECRET_KEY`/`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` en Production = clés live, en Preview = clés de test) — voir "Cagnotte et frais" plus haut, qui détaille la bascule live. Ce paragraphe décrivait un état antérieur (Stripe encore uniquement en test des deux côtés), gardé tel quel pour l'historique du montage Vercel, mais ne plus s'y fier pour le statut Stripe.
- **`components/layout/BandeauEnvironnement.tsx`** : bandeau discret ajouté en haut de `app/layout.tsx`, visible uniquement quand `VERCEL_GIT_COMMIT_REF` (variable système Vercel, jamais présente en local) est renseignée et différente de `main` — donc sur l'alias `dev` et sur les previews de PR, jamais sur `kdovie.com`/`kdovie.vercel.app` ni en `npm run dev` local. N'a pas eu besoin d'être retouché malgré le changement de plan : il se base sur le nom de branche réel, pas sur les libellés Production/Preview de Vercel.
- **Incident post-bascule, corrigé** : pendant la courte fenêtre où `dev` était temporairement configurée comme "Production Branch" (tentative du plan initial), un commit poussé sur `dev` à ce moment-là a été promu déploiement de production actif — remettre le réglage sur `main` ensuite n'a pas fait revenir automatiquement l'ancien déploiement en ligne. Corrigé via "Promote to Production" sur le dernier déploiement `main` dans l'onglet Deployments. Ce même commit `dev`, construit pendant cette fenêtre, avait aussi été bâti sous le type d'environnement "Production" (donc avec les vraies variables de prod, pas les overrides `kdovie-dev`) — corrigé en le reconstruisant via "Redeploy" en choisissant explicitement l'environnement **Preview**. Épisode ponctuel lié à la bascule temporaire, pas un problème structurel du montage final.

**Mise à jour du 15 novembre 2026 — base de dev indisponible** : le projet Supabase `kdovie-dev`
(`hvyinuoebkzghrbcbnqa`) est en pause et ne peut pas être réactivé sur l'offre gratuite. Décision
de l'utilisateur : on reste sur la prod pour le moment. Conséquences : toute migration va
directement en prod (feu vert de l'utilisateur avant chaque `db push`, vérifier
`supabase/.temp/project-ref` après tout `link`) ; les tests qui écrivent en base se font sur la
prod avec nettoyage immédiat (préférer lecture seule / transactions annulées / aperçus avec
données bouchon) ; la preview Vercel de la branche `dev` pointe encore vers la base en pause et
ne fonctionne plus pour ce qui touche à la base. Le workflow git (`dev` puis `main` à la demande)
reste inchangé. Dernière migration présente en dev : `0026`.

## Page d'attente en production (19 août 2026)

Décision avec l'utilisateur : masquer la version actuelle (encore une bêta) aux visiteurs de `kdovie.com`, le temps de finir le travail restant avant un vrai lancement.

- **`proxy.ts`** (racine du projet — pas `middleware.ts` : Next.js 16 a renommé le fichier, `middleware.ts` fait planter le build s'il coexiste avec `proxy.ts`, piège rencontré à l'implémentation) : si `MAINTENANCE_MODE=true`, réécrit (rewrite, pas redirect — l'URL visitée reste inchangée dans le navigateur) toute requête vers `app/bientot-disponible/page.tsx`, une page statique minimale (logo, message, contact). Exclut les routes `/api/*` (webhooks Stripe, Send Email Hook Supabase — doivent continuer à répondre normalement, ce ne sont pas des visiteurs humains) et les assets Next.js. La logique de maintenance est jouée en premier, avant `updateSession` (rafraîchissement de session Supabase déjà en place dans ce fichier, voir `lib/supabase/middleware.ts`) — les deux cohabitent dans la même fonction `proxy` plutôt que dans deux fichiers séparés, Next.js n'autorisant qu'un seul point d'entrée middleware/proxy par projet.
- **Contournement** : un lien `kdovie.com/?acces=<jeton>` (comparé à `MAINTENANCE_BYPASS_TOKEN`) pose un cookie `kdovie_acces` (30 jours, httpOnly) qui laisse passer ce navigateur — permet à l'utilisateur de continuer à vérifier la vraie prod sans désactiver la page d'attente pour tout le monde.
- **Activation limitée à la prod par construction** : `MAINTENANCE_MODE`/`MAINTENANCE_BYPASS_TOKEN` doivent être posées sur Vercel dans le scope **Production uniquement** (jamais Preview) — l'environnement de dev (alias `kdovie-git-dev-...`) n'est donc jamais concerné, sans logique conditionnelle supplémentaire dans le code, cohérent avec le montage de la section "Environnements dev/prod séparés" ci-dessus.
- **Pour désactiver la page d'attente au vrai lancement** : repasser `MAINTENANCE_MODE` à `false` (ou supprimer la variable) côté Vercel, puis redéployer `main` — aucun changement de code nécessaire.
- **Statut (19 août 2026) : `MAINTENANCE_MODE=true` et `MAINTENANCE_BYPASS_TOKEN` posées sur Vercel, scope Production uniquement.** `dev` mergée dans `main` (commit `37bb51f`, fast-forward), déployé et vérifié en conditions réelles par l'utilisateur sur les différents domaines : `kdovie.com` affiche bien la page d'attente aux visiteurs normaux, le contournement `?acces=<jeton>` fonctionne. Terminé.
- **Interrupteur remplacé par un indicateur en base le 20 août 2026** (voir "Bouton admin pour basculer le mode maintenance" plus bas) : `MAINTENANCE_MODE` n'est plus lu par le code, `MAINTENANCE_BYPASS_TOKEN` reste inchangé (c'est un secret, pas un interrupteur). La variable `MAINTENANCE_MODE` peut être retirée de Vercel quand l'utilisateur le souhaite, elle n'a plus d'effet.

## En-tête unifié pour les organisateurs connectés + page Contact (19 août 2026)

Constat de l'utilisateur : les pages "sobres" (mentions légales, CGU, CGV, Aide — toutes construites via `PageLegale`) n'affichent aujourd'hui que le logo dans leur en-tête, quel que soit l'état de connexion. À côté de ça, chaque page du compte organisateur a sa propre navigation d'en-tête, légèrement différente d'une page à l'autre (ex. "Voir toutes mes listes" + pill "Mon compte" avec le pseudo sur `/compte/evenements/[slug]` et `/compte/evenements/nouveau` ; juste une pill "Mon compte" sur `/compte` ; "Aide" + "Mes listes" sur `/compte/profil`, sans "Mon compte" puisqu'on y est déjà).

Décision : uniformiser en un seul comportement, pour un organisateur **connecté**, sur absolument toutes les pages du site (y compris les 5 pages sobres, l'accueil, `/connexion`, tout le compte, et `/liste/[slug]` si l'organisateur consulte sa propre liste connecté) :

- Logo toujours à gauche, inchangé partout.
- En haut à droite, exactement deux éléments, toujours dans cet ordre, toujours les deux présents même sur la page qu'ils désignent (pas de logique "masquer le lien vers la page courante") :
  1. **"Mes listes"** → `/compte`
  2. **"Mon compte"** → `/compte/profil`
- Étiquette du bouton "Mon compte" toujours le texte littéral "Mon compte" — simplification par rapport à la pill actuelle à deux lignes avec le pseudo affiché (`nomAffiche`), qui disparaît au profit de ce libellé unique et constant.
- Rien d'autre dans cette zone : pas de bouton "+ Nouvelle liste" dans l'en-tête (il reste où il est déjà ailleurs sur `/compte`), pas de lien "Aide" dans l'en-tête (reste uniquement en pied de page comme aujourd'hui).
- **État déconnecté : hors périmètre, ne pas toucher.** Chaque page garde son en-tête actuel pour un visiteur non connecté (nav marketing de l'accueil, logo seul sur les pages sobres, etc.).
- **Implémentation suggérée** : un composant partagé (ex. `components/layout/NavConnecte.tsx`) rendu conditionnellement dans chaque en-tête de page, `estConnecte`/session déterminée côté serveur comme le fait déjà `app/page.tsx` pour l'accueil. Les pages sobres (`mentions-legales`, `cgu`, `cgv`, `aide`, `contact`) n'ont aujourd'hui aucune vérification de session — à ajouter, même schéma que l'accueil. Le composant partagé `PageLegale` (utilisé par ces pages) devra probablement accepter cette info en prop pour afficher la bonne chose dans son en-tête.

**Nouvelle page `/contact`** : formulaire (nom, email, message) plutôt qu'un simple lien mailto — nouvelle Server Action + nouveau template email (même schéma `EmailLayout`/`emailStyles` que les 5 emails transactionnels existants), envoyé à `contact@kdovie.com`, avec le `reply-to` positionné sur l'email du visiteur pour pouvoir lui répondre directement (`sendTransactionalEmail`/`lib/send-email.ts` à étendre pour accepter ce paramètre, il ne le fait pas aujourd'hui). Un champ honeypot (input invisible que seul un bot remplirait) en protection anti-spam légère, pas de dépendance supplémentaire. Page dans le style des autres pages sobres (`PageLegale`). Tous les liens "Contact" actuellement morts (`href="#"`) dans les pieds de page du produit doivent pointer vers `/contact` — même traitement que "Aide" → `/aide` fait précédemment.

**Statut : implémenté et testé dans la mesure du possible (19 août 2026).**

- `components/layout/NavConnecte.tsx` : composant partagé, rend `null` si `estConnecte` est faux (chaque page décide de la valeur à lui passer). Posé sur les 4 pages sobres via `PageLegale` (nouvelle prop `estConnecte`, défaut `false`), l'accueil (`AccueilClient`, remplace les boutons "Mes listes"/"Créer ma liste" connectés — l'état déconnecté n'a pas bougé), `/connexion` (bascule entre "Aide" et `NavConnecte` selon la session), et tout `/compte/*` (remplace les pills à pseudo/avatar — `initiales`, `nomAffiche` et les requêtes `profiles` devenues inutiles retirés au passage sur les pages où elles ne servaient qu'à ça). Les 4 pages sobres + `/connexion` n'avaient aucune vérification de session avant cette tâche — ajoutée, même schéma que `app/page.tsx`.
- **`/liste/[slug]` : cas clarifié avec l'utilisateur** — l'en-tête connecté n'apparaît que si le visiteur connecté est l'organisateur de *cette* liste précise (`user.id === event.organizer_id`), pas pour n'importe quel visiteur connecté par ailleurs. Cette page reste pensée pour des invités sans compte ; un simple compte Kdovie ouvert dans le même navigateur ne doit pas y changer l'affichage.
- **`/contact`** : `app/contact/contact-actions.ts` (`sendContactMessage`, honeypot silencieusement ignoré plutôt que signalé), `components/contact/ContactForm.tsx` (mêmes conventions que `ConnexionForm` : états idle/envoi/envoye/erreur), `components/emails/ContactEmail.tsx`. `lib/send-email.ts` étendu sur deux points : `replyTo` optionnel, et le retour passe de `void` à `boolean` — les 5 emails existants ignorent déjà la valeur de retour (aucune régression), mais `/contact` en a besoin puisque l'email est l'action elle-même : si l'envoi échoue, il n'y a rien d'autre à "protéger" comme pour une réservation ou une cotisation, l'utilisateur doit pouvoir le savoir plutôt que de croire son message parti.
- **Testé réellement** : `tsc`/`lint`/`build` propres à chaque étape. Rendu visuel vérifié par capture d'écran (page `/contact` complète, en-tête connecté isolé via une page de preview temporaire avec `estConnecte` forcé à `true`) — conforme au cahier des charges. **Pas testé** : le cas `/liste/[slug]` en conditions réelles avec un vrai compte organisateur propriétaire connecté (le compte de test `tlachat@gmail.com` avait été supprimé plus tôt dans la session via `cleanup-organizer.mjs`) — la logique (comparaison directe de deux uuid) repose sur le même composant `NavConnecte` déjà vérifié visuellement ailleurs, mais n'a pas été revue à l'écran sur cette page précise.

## Bouton admin pour basculer le mode maintenance (20 août 2026)

Demande de l'utilisateur : un bouton dans `/admin` pour passer le site en/hors maintenance, plutôt que de devoir aller changer `MAINTENANCE_MODE` sur Vercel et attendre un redéploiement (~1-2 min, pas instantané). Deux architectures possibles posées à l'utilisateur : appeler l'API Vercel pour modifier la variable d'environnement (nouveau secret `VERCEL_TOKEN`, effet différé), ou déplacer l'interrupteur en base Supabase (effet instantané, pas de nouveau secret). **Choix de l'utilisateur : l'indicateur en base.**

- **Migration `0020_app_settings.sql`** (écrite ; **appliquée depuis**, voir "Mode maintenance : coupé en prod" plus bas, qui dépend directement de cette table) : nouvelle table `app_settings`, une seule ligne (`id` fixe à 1, contrainte `check (id = 1)`), colonne `maintenance_mode` (boolean, défaut `false`). RLS activée avec une seule policy, lecture publique (`using (true)`) — nécessaire puisque `proxy.ts` interroge cette table pour chaque visiteur anonyme, avant toute authentification. Aucune policy d'écriture pour `anon`/`authenticated` : seule la clé `service_role` (Server Action admin, re-vérifiant `is_admin`) peut modifier cette ligne. Réutilise le trigger `set_updated_at()` déjà défini en migration 0001.
- **`proxy.ts`** : `MAINTENANCE_MODE` (variable d'environnement) remplacé par une lecture de `app_settings.maintenance_mode` à chaque requête, via un simple `fetch` REST vers Supabase (clé anon, pas le client `@supabase/ssr` complet — inutile pour une lecture publique d'une seule colonne). Si l'appel échoue (Supabase injoignable), on retombe sur "site en ligne" plutôt que de risquer de bloquer tous les visiteurs par erreur. Le mécanisme de contournement (`?acces=<jeton>` → cookie `kdovie_acces`, `MAINTENANCE_BYPASS_TOKEN`) reste inchangé, toujours en variable d'environnement (c'est un secret, pas un interrupteur à basculer). Optimisation : les visiteurs déjà munis du cookie de contournement sautent l'appel à la base, la maintenance ne les concerne de toute façon pas.
- **Isolation dev/prod obtenue sans code supplémentaire** : `app_settings` vit dans chaque base Supabase séparément (prod `ppsaiaesnvwnkzjisvdr` / dev `hvyinuoebkzghrbcbnqa`, voir "Environnements dev/prod séparés") — basculer la maintenance depuis `/admin` sur la prod n'affecte jamais l'environnement de dev, et inversement, par construction (contrairement à l'ancien `MAINTENANCE_MODE` qui nécessitait de bien le scoper "Production uniquement" sur Vercel pour obtenir cette isolation).
- **`setMaintenanceMode(enabled)`** (`app/admin/actions.ts`) : re-vérifie `isCurrentUserAdmin()` (même pattern que `restoreEvent`), écrit via `service_role`. **`MaintenanceToggle`** (`components/admin/MaintenanceToggle.tsx`), posé en haut de `/admin` : affiche l'état courant (pastille + texte), bascule directe pour repasser en ligne, confirmation en deux temps uniquement pour activer la maintenance (action plus impactante, masque le site à tous les visiteurs) — même mécanique de confirmation que la désactivation d'un organisateur (`OrganisateurCard`).
- **Testé** : `tsc`/`lint`/`build` propres à l'écriture. Migration `0020` appliquée depuis — le mécanisme est aujourd'hui la base même du mode maintenance en prod (voir "Mode maintenance : coupé en prod" plus bas), donc de facto exercé en conditions réelles.

## Workflow git

Fais un commit à chaque fois qu'une tâche du backlog (ou une fonctionnalité significative) est terminée et validée — pas un seul gros commit en fin de session. Message clair, en français, qui référence la tâche si pertinent (ex : "feat: ajout d'article multi-boutique avec scraping (#16)"). Ne commite jamais un état qui ne build pas ou dont les tests/lint échouent.

Le remote `origin` est configuré (https://github.com/thierrylachatpro/kdovie). Depuis le 18 août 2026, `git push` se fait systématiquement après chaque commit, sans attendre de confirmation — ne plus demander avant de pousser (règle précédente, abandonnée sur demande explicite de l'utilisateur).

Depuis le 19 août 2026 (voir "Environnements dev/prod séparés" ci-dessus) : le travail en cours se fait systématiquement sur la branche `dev`, jamais directement sur `main` — toute modification ou nouvelle fonctionnalité, sans exception. La bascule de `dev` vers `main` (donc vers la vraie prod, `kdovie.com`) est une décision qui appartient exclusivement à l'utilisateur : ni Claude Code ni le chef de projet Claude ne merge ou ne pousse vers `main` de leur propre initiative, même une fois une fonctionnalité testée et jugée prête. C'est lui, et lui seul, qui décide quand et quoi promouvoir en prod.

## Mode de collaboration

L'utilisateur pilote le produit avec un chef de projet Claude dans une conversation séparée (cadrage, décisions business/design, arbitrages). Ce fichier est le résumé de ce qui a été décidé là-bas. Si une décision fonctionnelle ou business manque ici pour avancer, pose la question à l'utilisateur plutôt que de trancher seul — il pourra la reporter dans l'autre conversation pour que ce fichier soit mis à jour en conséquence.

## Positionnement juridique de Kdovie (2 novembre 2026)

Kdovie est porté par la SASU Prowebia sans modification de l'objet social : Kdovie est un **éditeur
de service web**, jamais un intermédiaire rémunéré sur des transactions entre tiers.

- Cagnottes : gratuites, `TAUX_KDOVIE = 0` jusqu'à nouvel ordre. Ne pas réactiver de commission en %
  sans décision explicite de l'utilisateur (nécessiterait une modification des statuts).
- Paiements : destination charges + `on_behalf_of` → l'organisateur est le marchand officiel
  (merchant of record) ; Kdovie ne détient jamais les fonds. Ne pas retirer `on_behalf_of`,
  ne pas passer aux direct charges (non recommandées pour les comptes Express v1).
- Vocabulaire : ne jamais décrire Kdovie comme « collectant » ou « reversant » l'argent des cagnottes
  (textes du site, CGU, CGV, aide, ce fichier). Formulation à utiliser : « les paiements sont traités
  par Stripe, directement au profit de l'organisateur ».
- Affiliation : présentée comme liens partenaires (revenu publicitaire du site), mention
  « Lien partenaire : Kdovie peut être rémunéré, sans coût supplémentaire pour vous ».
- CGU : acceptation du Contrat de compte connecté Stripe + responsabilité de l'organisateur sur
  remboursements et contestations (2 novembre 2026) — articles 5 et 6 de `/cgu`.
- **Appliqué le 2 novembre 2026** : `/aide`, `/cgv` (§2, titre §3 « Prix et frais », §5), FAQ et
  démo de l'accueil reformulés selon ce vocabulaire. Le bouton « Me reverser cette cagnotte »
  devient **« Virer sur mon compte bancaire »** (`GiftItemCard`, `ReversementModal`, email de
  rappel, aide) ; « déjà reversés » → « déjà virés ». Seuls les noms internes (fichiers, fonctions
  `reverserCagnotteArticle`, table `gift_item_payouts`) gardent l'ancien terme.

## Commission Kdovie suspendue à 0 % (2 novembre 2026)

Décision de l'utilisateur, pour rester dans l'objet social actuel de Prowebia (voir "Positionnement juridique de Kdovie") : **plus aucune commission Kdovie sur les
cotisations, jusqu'à nouvel ordre.** Les frais de traitement Stripe restent répercutés comme avant
(selon `fee_mode`) — Kdovie ne gagne rien mais ne perd rien non plus.

- `lib/fee-calculation.ts` : `TAUX_KDOVIE = 0` (au lieu de `0.01`). Toute la chaîne en découle
  sans autre changement : formule `frais_en_sus`, `application_fee_amount` envoyé à Stripe
  (= frais Stripe seuls, toujours nécessaire puisque la plateforme paie ces frais sur une destination
  charge, voir "Bug frais Stripe absorbés par Kdovie"), détail affiché à l'invité. Vérifié : 20 € net
  → 20,56 € prélevés, 20,00 € à l'organisateur, 0,56 € d'`application_fee_amount`, 0 € de commission.
- `ContributionModal` : la ligne "Frais de traitement Kdovie" n'est affichée que si la commission
  est > 0 (masquée tant qu'elle vaut 0, réapparaît automatiquement à la réactivation).
- Textes mis à jour (pas de mention d'une commission qui n'est pas prélevée) : `/cgv` section 3
  (date de mise à jour au 2 novembre 2026), `/aide` et FAQ de l'accueil ("Est-ce que Kdovie est
  gratuit ?").
- **Limite connue** : `/admin` et `/admin/cotisations` recalculent la commission à partir de
  `TAUX_KDOVIE` (aucune valeur stockée par cotisation) — les cotisations passées, réellement
  prélevées à 1 %, y apparaissent désormais à 0 €. Les vrais montants restent consultables dans le
  dashboard Stripe (frais perçus).
- **Pour réactiver** : `TAUX_KDOVIE = 0.01`, et rétablir les mentions de commission dans `/cgv`,
  `/aide` et `AccueilClient` (voir le commit de cette section pour le texte d'origine).

## Partage d'une liste en story (Instagram / TikTok)

Décision utilisateur du 15 novembre 2026, à développer. Objectif : permettre à l'organisateur de diffuser sa liste en story sur ses propres réseaux, **le plus simplement possible** — un seul bouton, un seul format, aucun réglage.

Contexte et contraintes techniques (ne pas rechercher d'autre approche) :
- Instagram et TikTok n'offrent **aucun lien de partage web** (pas d'équivalent à `facebook.com/sharer`). Le deep link Stories d'Instagram et le Share Kit de TikTok sont réservés aux apps natives, hors périmètre v1.
- On passe donc par un **visuel généré** + la **Web Share API** (`navigator.share({ files })`) sur mobile, avec repli téléchargement.
- Pas de format « publication » (carré / 4:5) : **story uniquement**, décision assumée pour ne pas compliquer l'interface.

### Interface — un seul bouton

Dans la carte de visibilité `VisibiliteListe.tsx` (page `/compte/evenements/[slug]`), à côté de l'invitation par email et du lien copié existants : bouton **« Partager en story »**.

- Désactivé (grisé, comme le QR) tant que la liste est en `brouillon` — même logique que le reste de la carte.
- État d'attente avec `KdovieSpinner` (ne pas créer d'autre indicateur de chargement).

Comportement au clic :
1. **Copier l'URL publique seule** dans le presse-papier (`navigator.clipboard.writeText`). **Uniquement l'URL**, pas de phrase autour : le champ du sticker Lien d'Instagram n'accepte qu'une adresse.
2. Récupérer le visuel (fetch de la route image ci-dessous → `File` PNG).
3. **Si `navigator.canShare({ files: [file] })`** (iOS Safari, Chrome Android) → `navigator.share({ files: [file] })`. Le menu natif propose Instagram, TikTok, « Enregistrer l'image »… Ne pas passer `url`/`text` dans le share : certaines apps ignorent alors le fichier.
4. **Sinon** (ordinateur, navigateur sans partage de fichiers) → téléchargement du PNG (lien `download`), sans afficher d'erreur.
5. `AbortError` (l'utilisateur ferme le menu de partage) : ignorer silencieusement.

Message affiché après le clic (toast ou texte sous le bouton, tutoiement) :
- Mobile (partage) : « Ta story est prête ! Le lien est copié : colle-le dans un sticker Lien, sur la flèche, pour que tes proches arrivent directement sur ta liste. »
- Ordinateur (téléchargement) : « Ton visuel est téléchargé et le lien est copié. Envoie l'image sur ton téléphone pour la publier en story, puis colle le lien dans un sticker Lien sur la flèche. »

### Visuel story — route image

Nouvelle route, même technique que `app/liste/[slug]/opengraph-image.tsx` (`next/og` `ImageResponse`, flexbox pur, **pas de police custom**, appels REST sans `cookies()`), ex. `app/liste/[slug]/story-image/route.tsx` :
- PNG **1080×1920**, `Content-Disposition: inline; filename="kdovie-story-{slug}.png"` (le nom sert au téléchargement et au fichier partagé).
- Prénom via la RPC existante `get_list_organizer_first_name(p_slug)` si besoin, repli gracieux sans prénom.
- Répondre 404 si liste inconnue, supprimée ou en `brouillon`.

Contenu, de haut en bas, sur fond crème `#FFF8F0` (palette déjà validée : corail `#E8734A`, jaune `#F5B942`, sauge `#8BA888`) :
1. Logo Kdovie (SVG canonique, ne pas en redessiner un).
2. Grande phrase **à la première personne** (c'est l'organisateur qui publie), choisie automatiquement selon `events.type` — rien à saisir. « Notre » pour les événements de couple/famille, « ma » sinon :
   - `naissance` : « Bébé arrive bientôt ! Si vous voulez nous gâter, notre liste est par ici »
   - `anniversaire` : « C'est bientôt mon anniversaire ! Une petite idée ? Ma liste est ici »
   - `mariage` : « On se dit oui ! Merci de partager ce moment avec nous, voici notre liste »
   - `noel` : « Le Père Noël a besoin d'un coup de main ? Voici ma liste »
   - `pot_depart` : « Une nouvelle page commence ! Pour participer, c'est par ici »
   - `cremaillere` : « On a enfin notre chez-nous ! Notre liste pour l'équiper est ici »
   - `bapteme` : « Un beau jour se prépare ! Voici la liste pour le baptême »
   - `null` (type facultatif) : « Envie de me faire plaisir ? Ma liste est par ici »
   Centraliser ces phrases dans une petite fonction pure (ex. `lib/story-message.ts`), pas en dur dans la route.
3. Nom de la liste en plus petit.
4. **Zone réservée au sticker Lien**, dans le tiers inférieur : emplacement vide clairement délimité (pointillés ou cadre arrondi), flèche vers le bas et texte « Touche le lien juste ici ». Garder ~250 px de marge en haut et en bas (zones couvertes par l'interface d'Instagram/TikTok).
5. Sous la zone, l'**URL publique en clair** et en petit (`kdovie.com/liste/{slug}`), en secours si le sticker n'est pas ajouté et pour TikTok (lien non cliquable en story).
6. Mention discrète « sur kdovie.com ».

**Pas de QR code sur ce visuel** : la personne qui regarde la story est déjà sur son téléphone et ne peut pas scanner son propre écran. Le QR existant de `VisibiliteListe` reste inchangé (usage imprimé : faire-part, affichettes).

### À vérifier

- `tsc` / `lint` / `build` propres.
- Route image : 200 `image/png` 1080×1920 pour chaque type d'événement + `null`, accents corrects, rendu vérifié par capture ; 404 sur slug inconnu et sur liste en brouillon.
- Test réel sur iPhone (Safari) et Android (Chrome) : le menu de partage s'ouvre avec l'image, Instagram la reçoit en story, le lien collé dans le sticker fonctionne.
- Ordinateur : téléchargement + lien copié + bon message.

**Révision du 15 novembre 2026 (retour de l'utilisateur)** :
- **Usage visé : story ou message privé, sur Instagram comme sur TikTok** (pas de publication dans le fil). Bouton renommé « Partager en story ou en message » ; le menu de partage natif reste le mécanisme (il propose story et messages des deux apps).
- **Visuel refait pour mettre la marque en avant** : bandeau aux trois couleurs en haut, grand logo canonique + « kdovie » + baseline « Un seul compte, toute une vie de cadeaux », phrase selon le type, nom de la liste, puis le **lien court en grand** dans un bandeau corail (« Ma liste est ici »), taille de texte ajustée à la longueur pour tenir sur une ligne (jusqu'à 40 caractères d'alias). **Retirés** : « Touche le lien juste ici », la flèche et le cadre en pointillés — chacun ajoute un sticker Lien ou colle le lien où il veut. Mention « sur kdovie.com » retirée (le lien affiché la contient déjà).
- **Le lien copié est annoncé** : aide permanente sous le bouton (« Instagram ou TikTok. Le lien de votre liste est copié en même temps, prêt à coller. »), message « Lien copié : … » dès le clic, puis message final qui affiche le lien copié. Textes au vouvoiement, comme le reste de la carte.

**Seconde révision du visuel (15 novembre 2026)** : retirés « Ma liste est ici » et le nom de la liste ; trois blocs répartis sur la hauteur (`justifyContent: space-around` — Satori n'accepte pas `space-evenly`) : marque (logo, « kdovie », baseline), thème + phrase, lien court. Ambiance par type via `storyTheme` (`lib/story-message.ts`) : grand emoji dans une pastille blanche (🍼 naissance, 🎂 anniversaire, 💍 mariage, 🎄 Noël, 🎉 pot de départ, 🏡 crémaillère, 🕊️ baptême, ✨ sans type) et fond dégradé crème → teinte assortie ; confettis aux couleurs de la marque dans les marges. Les emojis sont chargés par `next/og` depuis le CDN Twemoji au rendu : s'il ne répond pas, l'emoji peut manquer, le reste du visuel sort normalement.

**Bouton unique « Partager » (15 novembre 2026, décision utilisateur)** : l'invitation par email (« Inviter mes proches ») est **masquée**, pas supprimée — drapeau `AFFICHER_INVITATION_EMAIL = false` en tête de `VisibiliteListe.tsx` ; formulaire, `sendInvitations` et `InvitationEmail` restent dans le code pour pouvoir la réactiver. Le bouton de partage (même comportement : visuel story + lien copié) s'appelle désormais simplement « Partager » et prend le style du bouton principal (corail). Aide sous le bouton : « En story ou en message, sur Instagram ou TikTok. Le lien de votre liste est copié en même temps, prêt à coller. »

**Invitation par email réactivée (15 novembre 2026, décision utilisateur)** : la fenêtre de partage des ordinateurs ne propose pas toujours l'email (Windows depuis le remplacement de « Courrier » par le nouvel Outlook, messageries web jamais). `AFFICHER_INVITATION_EMAIL = true`, bouton renommé **« Envoyer une invitation »** (corail, bouton principal). « Partager » reste en dessous, en jaune, avec une icône SVG « téléphone + flèche de partage » (`IconeTelephonePartage`) à la place de l'emoji 📱, pour signaler un usage plutôt mobile.

**Bouton « Envoyer le lien » (27 novembre 2026, décision utilisateur)** : nouveau bouton (jaune)
entre « Envoyer une invitation » et le partage story, pour SMS / WhatsApp / Messenger / mail. Ouvre
le menu de partage avec un **message déjà rédigé contenant le lien** (`navigator.share({ text })`,
sans image ni champ `url` séparé ; l'aperçu vient de l'image Open Graph). Message selon le type de
liste, à la première personne (`messageLien` dans `lib/story-message.ts`, ex. « Une idée pour Noël ?
Voici ma liste : kdovie.com/kdo/… »). Sans menu de partage (ordinateur) : message complet copié.
Le bouton story devient **« Partager en story »** (bordure jaune, fond blanc), image seule, inchangé
sinon.

## Refonte du bloc « Partager la liste » (28 novembre 2026)

Brief utilisateur (vide au centre sur PC, aides qui cassaient l'alignement, « Fermer la liste »
mélangé au partage, bloc trop long sur mobile). `components/evenements/VisibiliteListe.tsx` :

- **Retirés de l'affichage** : QR code, URL et « Copier le lien » (logique `qrUrl`/`handleCopy`
  conservée, marquée pour un retour ultérieur). **Exception** : tant que la liste n'a jamais été
  ouverte, la ligne `kdovie.com/kdo/… · Modifier` reste (seul accès à la personnalisation du lien
  court).
- **« Fermer la liste » → « Rendre la liste privée »** (cadenas, bordure sauge, même action
  `updateEventStatus`, pas de confirmation, il n'y en avait pas). État privé : titre « Liste privée :
  vous seul la voyez », bouton « Partager à nouveau la liste » si la liste a déjà été ouverte
  (`first_opened_at`), sinon « Ouvrir ma liste aux invités ». Les cartes de partage sont masquées
  quand la liste est privée.
- **PC (`lg`)** : statut (`h2`) + bouton de visibilité compact en haut, puis 3 cartes égales (Inviter
  par e-mail / Envoyer le lien / Partager en story) avec leur aide dans la carte. **Mobile** : textes
  courts, « Envoyer le lien » jaune pleine largeur, tuiles Inviter + Story, filet puis « Rendre la
  liste privée » pleine largeur.
- **Couleurs** (contraste ≥ 4,5:1) en tokens du thème (`app/globals.css`) : `orange-fonce` `#B34A25`
  (+ `-survol`), `jaune-texte`, `brun-doux` `#6B5446`, `sauge-fond`/`-bordure`/`-survol`/`-filet`.
  Focus visible : anneau jaune.
- **« Envoyer le lien »** : `navigator.share({ title, text, url })` avec le message **sans** le lien
  (`messageSansLien`, `lib/story-message.ts`) et le lien dans `url`. Sans menu de partage ou en cas
  d'échec hors annulation : **le lien** est copié (« Lien copié : … »), et non plus le message entier.
- Inchangés : textes « Brouillon »/« Liste ouverte » du tableau de bord, « momentanément fermée » côté
  invité, fenêtre de rappel brouillon (« Publier ma liste »).

## Fenêtre de rappel « liste encore en brouillon »

Décision utilisateur du 15 novembre 2026, à développer. Constat : beaucoup de listes restent en `brouillon`, les organisateurs ne semblent pas voir qu'il faut les ouvrir aux invités.

- **Où** : page de gestion `/compte/evenements/[slug]`, à l'arrivée sur la page.
- **Quand** : uniquement si `events.status = 'brouillon'` **et** la liste contient au moins un article (`gift_items`) — une liste vide n'a rien à montrer, la pousser à la publication serait prématuré.
- **Fréquence** : « Plus tard » masque la fenêtre pour la session, mémorisé par liste dans `sessionStorage` (clé du type `kdovie-rappel-brouillon-{slug}`, lecture/écriture dans un `try/catch`). Elle réapparaît à la visite suivante, pas à chaque rechargement.
- **Texte (tutoiement)** : titre « Ta liste est encore en brouillon », corps « Tes invités ne peuvent pas encore la voir. Tu veux la publier maintenant ? »
- **Boutons** : « Publier ma liste » (bouton principal corail) → **même action serveur** que le bouton existant « Ouvrir ma liste aux invités » de `VisibiliteListe` (ne pas dupliquer la logique), avec `KdovieSpinner` pendant l'attente ; « Plus tard » (bouton secondaire).
- **Après publication** : fermer la fenêtre, afficher une courte confirmation (« Ta liste est en ligne ! Partage-la maintenant avec tes proches. ») et faire défiler jusqu'à la carte de visibilité (email, lien, story).
- **Accessibilité** : vraie modale (`role="dialog"`, `aria-modal`, focus piégé, fermeture à Échap = « Plus tard »).

### À vérifier
- Liste brouillon avec articles → la fenêtre s'affiche ; « Plus tard » → ne revient pas au rechargement, revient dans un nouvel onglet/nouvelle session.
- Liste brouillon vide → aucune fenêtre. Liste ouverte → aucune fenêtre.
- « Publier ma liste » → statut `ouverte`, badge et carte de visibilité à jour, page publique `/liste/[slug]` affiche bien le contenu.

## Liens courts mémorisables `kdovie.com/kdo/{alias}` (15 novembre 2026)

Décision utilisateur du 15 novembre 2026, à développer. Objectif : un lien de liste court et **mémorisable**, que l'organisateur peut dicter, écrire sur un faire-part ou afficher sur la story — à la place de `kdovie.com/liste/noel-de-francis-et-paule-i7hd3`.

Choix déjà tranchés (ne pas rouvrir) :
- **Préfixe `/kdo/`** (« kdo » = cadeau, clin d'œil à la marque). `/l/` écarté (trop proche du `i`).
- **Alias en mots, proposé automatiquement puis modifiable par l'organisateur** (ex. `julie-noel`). Écartés : code aléatoire (`7xk3pq`, pas mémorisable), réutilisation du suffixe du slug (pas mémorisable, caractères ambigus, unicité non garantie), raccourcisseur externe (bit.ly).
- **Le slug et `/liste/[slug]` ne changent pas** : l'alias est une porte d'entrée en plus, qui redirige vers la page publique existante. Canonical, sitemap, OG, liens internes (admin, recherche, annulation de réservation) restent sur `/liste/[slug]`.
- **Verrouillage à la première ouverture** : l'alias est modifiable tant que la liste n'a jamais été ouverte aux invités ; dès la première ouverture il est définitif, même si la liste repasse en brouillon. Pas de table d'historique d'alias ni de redirection d'ancien alias.
- **Un alias n'est jamais réattribué**, même après suppression de la liste — même règle que les slugs retirés (unicité sur tous les événements, `deleted_at` compris).
- Risque accepté par l'utilisateur : un alias en mots est devinable (contrairement au suffixe aléatoire du slug). Faible pour une liste de cadeaux : adresse jamais affichée, brouillons invisibles, `/liste/[slug]` en `noindex`.

### Base de données — migration `0028_events_short_alias.sql`

(Numéro à ajuster si une migration a été ajoutée entre-temps. À appliquer sur `kdovie-dev` puis sur la prod, comme d'habitude.)

- `events.short_alias text` nullable, **index unique** (sur toute la table, supprimés compris). Contrainte `check (short_alias ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(short_alias) between 3 and 40)`.
- `events.first_opened_at timestamptz` nullable.
- **Trigger `before update of status`** : si `new.status = 'ouverte'` et `old.first_opened_at is null` → `new.first_opened_at = now()`. En trigger plutôt que dans le code, pour couvrir les deux chemins d'ouverture : `updateEventStatus` (`app/compte/evenements/[slug]/event-status-actions.ts`) et la bascule admin (`app/admin/listes/actions.ts`).
- **Trigger `before update of short_alias`** (garde-fou) : si `old.first_opened_at is not null` et que l'alias change → `raise exception`. Le verrouillage ne repose pas que sur l'interface.
- Rattrapage : `first_opened_at = created_at` pour les listes actuellement `ouverte` (approximation suffisante). Les listes en brouillon déjà ouvertes puis refermées sont indétectables : elles restent considérées comme jamais ouvertes, alias modifiable.
- RPC `is_short_alias_available(p_alias text) returns boolean`, `security definer`, `grant execute ... to authenticated` : vérifie sur **toute** la table (supprimés compris, invisibles via RLS pour l'organisateur). Même patron que `get_list_organizer_first_name`.
- Vérifier que `anon` peut lire `short_alias`, `slug` et `first_opened_at` sur `events` (pour la route `/kdo` et la page publique). Attention au précédent `first_name` (aucun accès anon en colonne) : tester en anonyme, pas seulement connecté.
- Mettre à jour `lib/supabase/types.ts`.

### Génération de l'alias — `lib/short-alias.ts` (fonctions pures)

- `normalizeAlias(saisie)` : réutilise `slugify` de `lib/slug.ts` (accents, majuscules, espaces et caractères spéciaux → tirets), puis coupe à 40 caractères sans laisser de tiret final. Ex. « Mariage d'Emma & Lucas ! » → `mariage-d-emma-lucas`.
- `suggestAlias({ firstName, type, name })` :
  - prénom renseigné + type → `prénom-motdutype`, avec : `naissance` → `naissance`, `anniversaire` → `anniversaire`, `mariage` → `mariage`, `noel` → `noel`, `pot_depart` → `depart`, `cremaillere` → `cremaillere`, `bapteme` → `bapteme`. Ex. `julie-noel`, `marc-depart`, `sophie-cremaillere`.
  - prénom sans type → `normalizeAlias(name)` ; sans prénom → `normalizeAlias(name)` (ex. `noel-de-francis-et-paule`).
  - résultat de moins de 3 caractères → repli `ma-liste`.
- `aliasVariants(base, annee)` : candidats en cas de collision, dans l'ordre `base-{année}` (année de l'événement si renseignée, sinon année courante), `base-2`, `base-3`… Ex. `julie-noel-2026`, `julie-noel-2`.

### Création d'une liste

Dans `app/compte/evenements/nouveau/actions.ts`, après la création réussie (boucle de slug existante inchangée) : calculer `suggestAlias` (prénom lu dans le profil de l'organisateur connecté), puis enregistrer le premier candidat libre parmi `[base, ...aliasVariants]` (en cas d'erreur d'unicité, passer au suivant ; même logique de tentatives bornées que `MAX_TENTATIVES_SLUG`). **Ne jamais faire échouer la création de la liste à cause de l'alias** : en dernier recours, `short_alias` reste `null` et le lien affiché retombe sur `/liste/[slug]`. Rien à ajouter au formulaire de création (simplicité).

Listes existantes : script ponctuel dans `scripts/` (service role, mêmes fonctions de `lib/short-alias.ts`) qui attribue un alias à chaque événement sans alias, supprimés exclus. À lancer sur dev puis prod, après la migration.

### Route `/kdo/[alias]`

`app/kdo/[alias]/page.tsx` (page serveur, pas de rendu) :
- Alias passé en minuscules, recherche de l'événement par `short_alias` (appels REST sans `cookies()`, comme `opengraph-image`).
- Trouvé → `permanentRedirect('/liste/{slug}')` (308). Sans risque de cache : la correspondance alias → slug ne change jamais (alias verrouillé une fois partagé, slug immuable). La page publique gère déjà brouillon, supprimée, etc.
- Introuvable → `notFound()` (réutiliser l'écran « Liste introuvable » existant, `noindex, nofollow`).
- Vérifier que `proxy.ts` (mode maintenance) laisse passer `/kdo/...` comme `/liste/...`, et que les aperçus WhatsApp/Facebook suivent bien la redirection (titre et image de la liste).

### Où le lien court remplace l'ancien

- `app/compte/evenements/[slug]/page.tsx` : `lienPublic` = `${SITE_URL}/kdo/${short_alias}` si l'alias existe, sinon l'URL `/liste/...` actuelle. Comme `VisibiliteListe` utilise `lienPublic` partout, cela couvre d'un coup : lien affiché, bouton copier, **QR code** (moins dense, plus facile à scanner), lien copié pour le sticker de la story, email d'invitation (`sendInvitations`).
- `app/liste/[slug]/story-image/route.tsx` : `urlAffichee` = `kdovie.com/kdo/{alias}` si l'alias existe, sinon l'URL actuelle.
- Ne pas toucher : emails transactionnels (réservation, cotisation, annulation), liens admin et recherche, canonical/OG/sitemap.

### Interface — carte de visibilité `VisibiliteListe.tsx`

Ligne du lien : `kdovie.com/kdo/julie-noel` + **[Modifier]** + **[Copier]**.

- **[Modifier]** n'apparaît que si `first_opened_at` est `null`. Champ en ligne avec préfixe fixe non éditable `kdovie.com/kdo/`, saisie normalisée en direct (`normalizeAlias`), vérification de disponibilité avec un délai d'environ 400 ms (`is_short_alias_available`) :
  - libre → « Disponible » (sauge) ;
  - pris → « Déjà utilisé » + 2-3 suggestions cliquables issues de `aliasVariants` (déjà vérifiées libres) ;
  - format invalide ou moins de 3 caractères → message d'aide.
  - Boutons « Enregistrer » (avec `KdovieSpinner`) / « Annuler ».
- Enregistrement : nouvelle server action `updateShortAlias(eventId, alias, slug)` — utilisateur connecté et propriétaire, alias renormalisé côté serveur, refus si `first_opened_at` non nul, erreur d'unicité → « Ce lien vient d'être pris, essaie une autre version », puis `revalidatePath` de la page de gestion.
- Tant que modifiable, petite mention sous la ligne : « Tu peux encore le personnaliser : il deviendra définitif dès que ta liste sera ouverte. »
- Une fois verrouillé : plus de bouton Modifier, mention « Ce lien est définitif depuis l'ouverture de ta liste. » *(Mention retirée le 15 novembre 2026 sur demande de l'utilisateur : une fois verrouillé, seul le bouton Modifier disparaît, aucun texte affiché.)*
- Fenêtre de rappel « liste encore en brouillon » : aucun changement nécessaire (le bouton « Publier ma liste » déclenche l'ouverture, le trigger verrouille l'alias).

### Page publique en brouillon

Dans `app/liste/[slug]/page.tsx`, écran brouillon actuel (« Cette liste n'est pas encore ouverte ») : si `first_opened_at` est renseigné, afficher plutôt « Cette liste est momentanément fermée » (avec un court texte : l'organisateur l'a refermée temporairement, le lien restera valable à sa réouverture). Sinon, texte actuel inchangé.

### À vérifier

- `tsc` / `lint` / `build` propres ; migration appliquée sur dev puis prod ; script de rattrapage lancé et vérifié (aucun événement non supprimé sans alias).
- Création d'une liste : alias proposé correct (prénom + type, sans prénom, sans type, collision → `-2026`).
- `/kdo/{alias}` → 308 vers `/liste/{slug}`, en navigation anonyme ; majuscules acceptées (`/kdo/Julie-Noel`) ; alias inconnu → « Liste introuvable » ; liste supprimée → « Liste introuvable » ; aperçu WhatsApp correct.
- Modification : normalisation en direct, disponibilité, suggestions, enregistrement ; impossible après la première ouverture (interface **et** trigger, tester un update direct).
- Ouvrir → refermer → l'alias reste identique, la page publique affiche « momentanément fermée » ; rouvrir → le même lien refonctionne.
- Lien copié, QR, email d'invitation et visuel story utilisent bien `kdovie.com/kdo/...`.
- Bascule admin ouverte/brouillon : `first_opened_at` bien renseigné à la première ouverture.

**Statut (15 novembre 2026) : implémenté et testé de bout en bout ; migration appliquée en prod ; script de rattrapage lancé en prod avec le feu vert de l'utilisateur (13 alias attribués, 0 échec, plus aucune liste non supprimée sans alias — vérifié) ; mis en ligne sur `main`.**

Écarts au cadrage, tranchés avec l'utilisateur avant de coder :
- **Pas de passage par `kdovie-dev`** : la base de dev est en pause et ne peut pas être réactivée (offre gratuite). Migration appliquée directement en prod avec le feu vert de l'utilisateur.
- **`lienPublic` construit sur `SITE_URL`** (toujours kdovie.com) au lieu de l'en-tête `host` utilisé jusqu'ici : le lien affiché, copié, le QR et l'invitation pointent toujours vers kdovie.com, même depuis une preview ou en local.
- **Suppression définitive admin** (`deleteEventPermanently`, vrai `DELETE`) : l'alias (comme le slug) redevient disponible. Exception acceptée par l'utilisateur ; seule la suppression organisateur (`deleted_at`) garantit qu'un alias n'est jamais réattribué.
- **Vouvoiement** au lieu du tutoiement des textes du cadrage, pour rester cohérent avec la carte de visibilité (« Vous pouvez encore le personnaliser : il deviendra définitif dès que votre liste sera ouverte. », « Ce lien est définitif depuis l'ouverture de votre liste. », « Ce lien vient d'être pris, essayez une autre version. »).
- **Garde-fou du trigger ajusté** : il bloque tout changement d'un alias **déjà attribué** après la première ouverture, mais laisse attribuer un **premier** alias (`old.short_alias is null`) même sur une liste déjà ouverte — sinon le script de rattrapage n'aurait pas pu traiter les listes ouvertes existantes.

Ce qui a été fait :
- **Migration `0028_events_short_alias.sql`** (appliquée en prod, `migration list` 0028 local = remote) : `short_alias` + contrainte de format + index unique sur toute la table, `first_opened_at`, rattrapage (`first_opened_at = created_at` pour les 9 listes ouvertes ; les 5 brouillons restent sans date), trigger `events_set_first_opened_at`, trigger `events_protect_short_alias`, RPC `is_short_alias_available` (exécutable par `authenticated` uniquement, refusée à `anon` — vérifié). `lib/supabase/types.ts` mis à jour à la main.
- **`lib/short-alias.ts`** : `normalizeAlias`, `isValidAlias`, `suggestAlias`, `aliasVariants` (retire un numéro final avant de suffixer : `julie-noel-2026` pris → `julie-noel-2`, pas `julie-noel-2026-2026`), `anneeAlias`, `normalizeAliasSaisie` (normalisation pendant la frappe, garde le tiret final).
- **Création** (`app/compte/evenements/nouveau/actions.ts`, `attribuerAlias`) : alias posé juste après l'insertion, candidats `[base, ...variantes]`, passe au suivant sur erreur d'unicité, n'échoue jamais (`try/catch`, alias laissé `null` au pire).
- **Route `app/kdo/[alias]/page.tsx`** : REST en clé anon, alias en minuscules, 308 (`permanentRedirect`) vers `/liste/{slug}` ; introuvable ou supprimée → `notFound()`. `app/kdo/[alias]/not-found.tsx` réexporte l'écran « Liste introuvable » de `/liste/[slug]`. `noindex, nofollow`. `proxy.ts` inchangé (`/kdo` traité comme `/liste`, maintenance coupée).
- **Lien partagé** : `lienPublic` (page de gestion) = `SITE_URL/kdo/{alias}` sinon `SITE_URL/liste/{slug}` → lien affiché (sans `https://`), copie, QR, invitation, sticker story. `story-image` affiche `kdovie.com/kdo/{alias}`.
- **Interface** (`VisibiliteListe`) : « Modifier » (libellé accessible « Modifier le lien court », la page ayant déjà un « Modifier » pour l'en-tête) visible tant que la liste n'a jamais été ouverte ; champ avec préfixe fixe, vérification de disponibilité à 400 ms via le client navigateur, états Disponible / Déjà utilisé + 3 suggestions libres / format invalide / « C'est votre lien actuel », Enregistrer (`KdovieSpinner`) / Annuler, Entrée/Échap. Action serveur `updateShortAlias` (`app/compte/evenements/[slug]/alias-actions.ts`).
- **Page publique** : brouillon avec `first_opened_at` → « Cette liste est momentanément fermée ».
- **Script `scripts/attribuer-alias.ts`** (`npx tsx scripts/attribuer-alias.ts`, simulation par défaut, `--confirm` pour appliquer). Simulation en prod : 13 alias à attribuer, 0 échec (ex. `thierry-obm0i` → `/kdo/thierry-noel`, `noel-de-francis-et-paule-i7hd3` → `/kdo/noel-de-francis-et-paule`).

Vérifié :
- `tsc` / `lint` / `build` propres.
- En base (prod, transaction annulée, aucun résidu) : date posée à l'ouverture et conservée à la fermeture, premier alias accepté sur liste ouverte, changement d'alias après ouverture **bloqué par le trigger**, format invalide refusé, disponibilité correcte (insensible à la casse). Lecture anonyme de `short_alias`/`first_opened_at` OK.
- De bout en bout avec un compte de test temporaire en prod (supprimé avec ses listes à la fin, vérifié) : création → `kdovie.com/kdo/test-kdo-lien`, seconde liste homonyme → `test-kdo-lien-2026` ; Modifier : saisie normalisée, « Déjà utilisé » + suggestions, « trop court », « Disponible », enregistrement ; `/kdo/ALIAS-EN-MAJUSCULES` → 308 vers `/liste/{slug}` en anonyme ; alias inconnu → 404 « Liste introuvable » ; ouverture → plus de Modifier + mention « définitif », QR en `/kdo/`, visuel story en `/kdo/` ; fermeture → « momentanément fermée », alias inchangé en base ; réouverture → même lien fonctionnel.
- **Non testé** : aperçu WhatsApp/Facebook à travers la redirection 308 (à vérifier en conditions réelles via le Sharing Debugger), envoi réel d'un email d'invitation (utilise `lienPublic`, donc le lien court), bascule admin ouverte/brouillon (couverte par le même trigger que l'ouverture organisateur, vérifiée en base).
