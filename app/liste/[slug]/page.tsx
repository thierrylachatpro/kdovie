import { prenomAffiche } from "@/lib/prenom";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { eventTypeIcon, eventTypeLabel } from "@/lib/event-types";
import ListePubliqueClient from "@/components/gift-items/ListePubliqueClient";
import type { FeeMode } from "@/lib/fee-calculation";
import { deriveOrganizerStripeStatus } from "@/lib/organizer-stripe-status";
import { getAffiliateLink } from "@/lib/affiliate-link";
import { isCurrentUserAdmin } from "@/lib/admin-auth";
import NavAnonyme from "@/components/layout/NavAnonyme";
import NavConnecte from "@/components/layout/NavConnecte";
import PiedDePage from "@/components/layout/PiedDePage";

// Les pages de liste portent des données personnelles (prénom d'organisateur,
// cadeaux, montants) — toujours noindex, quelle que soit la visibilité. follow:
// true pour laisser circuler le PageRank interne. Le title/description et
// l'image Open Graph (app/liste/[slug]/opengraph-image.tsx) restent soignés :
// c'est le lien que l'organisateur colle dans WhatsApp/Messenger.
export async function generateMetadata({
  params,
}: PageProps<"/liste/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: event } = await supabase
    .from("events")
    .select("name, organizer_id, deleted_at")
    .eq("slug", slug)
    .single();

  if (!event || event.deleted_at) {
    return { title: "Liste introuvable", robots: { index: false, follow: false } };
  }

  // RPC security definer : first_name n'est pas lisible par anon en direct
  // sur profiles (voir migration 0023).
  const { data: prenomBrut } = await supabase.rpc("get_list_organizer_first_name", {
    p_slug: slug,
  });
  const prenom = prenomAffiche(prenomBrut);

  const title = prenom ? `${event.name} — organisée par ${prenom}` : event.name;
  const description = prenom
    ? `Découvrez cette liste de cadeaux organisée par ${prenom} sur Kdovie. Réservez un cadeau ou participez à une cagnotte commune, sans créer de compte.`
    : "Découvrez cette liste de cadeaux sur Kdovie. Réservez un cadeau ou participez à une cagnotte commune, sans créer de compte.";

  return {
    title,
    description,
    alternates: { canonical: `/liste/${slug}` },
    robots: { index: false, follow: true },
    openGraph: {
      type: "website",
      siteName: "Kdovie",
      locale: "fr_FR",
      url: `/liste/${slug}`,
      title,
      description,
    },
  };
}

export default async function ListePubliquePage({
  params,
}: PageProps<"/liste/[slug]">) {
  const { slug } = await params;
  const supabase = await createClient();

  // Pas de filtre deleted_at ici : un admin doit pouvoir prévisualiser une
  // liste supprimée (ou en brouillon) en lecture seule, voir plus bas
  // estAdminViewer — CLAUDE.md > "Refonte du dashboard super-administrateur"
  // > "Section Listes".
  const { data: event } = await supabase
    .from("events")
    .select("id, type, name, event_date, slug, status, organizer_id, fee_mode, deleted_at, first_opened_at")
    .eq("slug", slug)
    .single();

  const estAdmin = await isCurrentUserAdmin();

  if (!event || (event.deleted_at && !estAdmin)) {
    // Couvre aussi bien un slug qui n'a jamais existé qu'une liste
    // supprimée par son organisateur (deleted_at renseigné) — un invité ne
    // doit voir aucune différence entre les deux cas, voir CLAUDE.md >
    // "Suppression d'une liste par l'organisateur". Un admin, lui, passe
    // outre pour prévisualiser (branche estAdminViewer plus bas).
    notFound();
  }

  // Un admin peut voir le contenu même si la liste est en brouillon ou
  // supprimée — en lecture seule, comme un invité normal, avec juste un
  // badge discret pour ne jamais confondre avec ce qu'un vrai invité voit.
  const estAdminViewer = estAdmin && (event.deleted_at !== null || event.status !== "ouverte");

  // En-tête connecté (Mes listes/Mon compte) uniquement quand l'organisateur
  // consulte sa propre liste — voir CLAUDE.md > "En-tête unifié pour les
  // organisateurs connectés + page Contact". Un simple invité connecté par
  // ailleurs (compte Kdovie sur un autre navigateur/onglet) ne le voit pas,
  // cette page reste pensée pour des invités sans compte.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const estProprietaire = user?.id === event.organizer_id;

  // RPC security definer : first_name n'est pas lisible par anon en direct
  // sur profiles (voir migration 0023). Renvoie null pour une liste supprimée
  // (aperçu admin) — acceptable, le nom de l'organisateur n'y est pas essentiel.
  const { data: organizerFirstName } = await supabase.rpc(
    "get_list_organizer_first_name",
    { p_slug: slug },
  );
  const organizerPseudo = prenomAffiche(organizerFirstName);

  // Lu avec le client service_role, côté serveur uniquement, et seulement la
  // colonne payouts_enabled : avec les droits du visiteur, un visiteur
  // connecté qui n'est pas l'organisateur ne voyait aucune ligne (RLS
  // « own ») et la page affichait à tort « Cagnotte bientôt disponible ».
  const { data: stripeAccount } = await createAdminClient()
    .from("organizer_stripe_accounts")
    .select("payouts_enabled")
    .eq("organizer_id", event.organizer_id)
    .maybeSingle();

  const organizerStripeStatus = deriveOrganizerStripeStatus(stripeAccount);

  const estOuverte = event.status === "ouverte" || estAdminViewer;

  const { data: giftItems } = estOuverte
    ? await supabase
        .from("gift_items")
        .select(
          "id, title, original_title, price_cents, image_url, source_url, status, mode, funded_amount_cents, position, contributions_closed_at",
        )
        .eq("event_id", event.id)
        .order("position", { ascending: true })
    : { data: null };

  const estVide = estOuverte && (giftItems?.length ?? 0) === 0;

  // Lien affilié calculé côté serveur, jamais dans ListePubliqueClient
  // ("use client") : getAffiliateLink lit une variable d'environnement
  // serveur (AMAZON_ASSOCIATE_TAG), absente du bundle navigateur — l'y
  // appeler produirait un mismatch d'hydratation (rendu serveur avec tag,
  // rendu client sans). Voir CLAUDE.md > "Liens d'affiliation (tâche #19)".
  const items = (giftItems ?? []).map((item) => {
    const affiliateUrl = item.source_url ? getAffiliateLink(item.source_url) : null;
    return {
      ...item,
      affiliate_url: affiliateUrl,
      is_affiliate: Boolean(item.source_url && affiliateUrl !== item.source_url),
    };
  });

  const dateFormatee = event.event_date
    ? new Date(event.event_date).toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  const metaParts = [event.type ? eventTypeLabel(event.type) : null, dateFormatee].filter(
    (part): part is string => Boolean(part),
  );

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex h-2">
        <span className="flex-[3] bg-corail" />
        <span className="flex-[2] bg-jaune" />
        <span className="flex-[1] bg-sauge" />
      </div>

      <header className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center justify-between gap-2.5 px-5 py-3.5 sm:gap-5 sm:px-10 sm:py-5">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <svg
            viewBox="0 0 56 56"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="block h-[30px] w-[30px] sm:h-[38px] sm:w-[38px]"
          >
            <rect x="10" y="24" width="36" height="22" rx="2" fill="#E8734A" />
            <rect x="7" y="16" width="42" height="10" rx="2" fill="#F5B942" />
            <rect x="25" y="16" width="6" height="30" fill="#FFF8F0" />
            <path
              d="M28 16C28 16 20 16 17 12C15 9.5 17 6 20 6C24 6 28 12 28 16Z"
              fill="#8BA888"
            />
            <path
              d="M28 16C28 16 36 16 39 12C41 9.5 39 6 36 6C32 6 28 12 28 16Z"
              fill="#8BA888"
            />
          </svg>
          <span className="flex flex-col leading-tight">
            <span className="font-heading text-[21px] font-bold tracking-tight text-corail sm:text-2xl">
              kdovie
            </span>
            <span className="hidden text-[13px] text-[#8A7263] sm:block">
              Un seul compte, toute une vie de cadeaux
            </span>
          </span>
        </Link>
        <NavConnecte
          estConnecte={estProprietaire}
          pseudo={organizerPseudo || user?.email?.split("@")[0] || null}
        />
        <NavAnonyme estConnecte={estProprietaire} />
      </header>

      <main className="mx-auto flex w-full max-w-[1180px] flex-1 flex-col px-4 pt-1.5 pb-10 sm:px-10 sm:pt-5 sm:pb-20">
        {estAdminViewer && (
          <div className="mb-4 rounded-2xl bg-[#F5E3C9] px-4 py-2.5 text-center text-sm font-semibold text-[#7A5A16]">
            Vue admin — liste {event.deleted_at ? "supprimée" : "non ouverte au public"}
          </div>
        )}
        {estOuverte && !estVide ? (
          <ListePubliqueClient
            eventId={event.id}
            slug={event.slug}
            eventName={event.name}
            typeIcon={eventTypeIcon(event.type)}
            organizerPseudo={organizerPseudo}
            metaText={metaParts.join(" · ")}
            initialItems={items}
            feeMode={event.fee_mode as FeeMode}
            organizerStripeStatus={organizerStripeStatus}
          />
        ) : (
          <>
            <section className="mb-7 rounded-[32px] bg-[#F7E7D6] p-9">
              <div className="flex flex-wrap items-center gap-5.5">
                <span className="flex h-19 w-19 flex-none items-center justify-center rounded-[26px] bg-corail text-[34px]">
                  {eventTypeIcon(event.type)}
                </span>
                <div className="min-w-60 flex-1">
                  <h1 className="font-heading text-[38px] leading-[1.1] font-bold text-[#C0512A]">
                    {event.name}
                  </h1>
                  {organizerPseudo && (
                    <p className="text-[15px] font-semibold text-corail">
                      Organisée par {organizerPseudo}
                    </p>
                  )}
                  <div className="text-[17px] text-[#7A6354]">{metaParts.join(" · ")}</div>
                </div>
              </div>
            </section>

            {!estOuverte && (
              <section className="rounded-[32px] border-2 border-[#F2DFC9] bg-white px-10 py-15 text-center">
                <div className="mx-auto mb-5.5 flex h-18 w-18 items-center justify-center rounded-[24px] bg-[#F5E3C9] text-3xl">
                  ⏳
                </div>
                {event.first_opened_at ? (
                  <>
                    <h2 className="font-heading text-[28px] font-bold text-[#4A3529]">
                      Cette liste est momentanément fermée
                    </h2>
                    <p className="mx-auto mt-3 max-w-[480px] text-[17px] leading-relaxed text-[#7A6354]">
                      Son organisateur l&apos;a refermée pour un petit moment. Gardez bien ce
                      lien : il fonctionnera de nouveau dès que la liste sera rouverte.
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="font-heading text-[28px] font-bold text-[#4A3529]">
                      Cette liste n&apos;est pas encore ouverte
                    </h2>
                    <p className="mx-auto mt-3 max-w-[480px] text-[17px] leading-relaxed text-[#7A6354]">
                      Son organisateur la prépare encore. Revenez avec ce même lien un peu plus
                      tard : les cadeaux apparaîtront dès qu&apos;elle sera partagée.
                    </p>
                  </>
                )}
              </section>
            )}

            {estVide && (
              <section className="rounded-[32px] border-2 border-[#F2DFC9] bg-white px-10 py-15 text-center">
                <div className="mx-auto mb-5.5 flex h-18 w-18 items-center justify-center rounded-[24px] bg-[#F7E7D6] text-3xl">
                  🎁
                </div>
                <h2 className="font-heading text-[28px] font-bold text-[#4A3529]">
                  Aucun cadeau pour le moment
                </h2>
                <p className="mx-auto mt-3 max-w-[480px] text-[17px] leading-relaxed text-[#7A6354]">
                  La liste est bien ouverte, mais elle est encore vide. Repassez dans quelques
                  jours, les idées arrivent souvent au fil de l&apos;eau.
                </p>
              </section>
            )}
          </>
        )}
      </main>

      <PiedDePage />
    </div>
  );
}
