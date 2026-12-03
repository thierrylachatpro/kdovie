"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { scrapeArticleUrl } from "@/app/compte/evenements/[slug]/scrape-action";
import { createGiftItem } from "@/app/compte/evenements/[slug]/gift-item-actions";
import KdovieSpinner from "@/components/ui/KdovieSpinner";
import { CHEMIN_EXTENSION, URL_EXTENSION_CHROME } from "@/lib/extensions";
import { estGoogleChrome } from "@/lib/navigateur";

// Le navigateur ne change pas en cours de visite : abonnement vide.
const sAbonnerAuNavigateur = () => () => {};

// useFormStatus doit être appelé depuis un descendant du <form>, pas depuis
// le composant qui le rend — d'où ce bouton séparé. Sans lui, le clic sur
// "Ajouter à la liste" ne donnait aucun retour visuel pendant l'aller-retour
// serveur (insertion + rafraîchissement de la page), ce qui donnait
// l'impression que c'était lent.
function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="font-heading mt-1.5 inline-flex items-center gap-2.5 self-start rounded-[18px] bg-corail px-6 py-4 text-base font-bold text-creme hover:bg-[#D45F37] disabled:opacity-60"
    >
      {pending && <KdovieSpinner className="h-4.5 w-4.5" variant="dark" />}
      {pending ? "Ajout en cours…" : "Ajouter à la liste"}
    </button>
  );
}

export default function AjouterArticleForm({
  eventId,
  slug,
}: {
  eventId: string;
  slug: string;
}) {
  // Encart de l'extension : seulement sur Google Chrome. Faux pendant le rendu
  // serveur, calculé après hydratation (pas de décalage serveur/client).
  const surChrome = useSyncExternalStore(sAbonnerAuNavigateur, estGoogleChrome, () => false);
  const [tab, setTab] = useState<"lien" | "manuel">("lien");
  const [linkRevealed, setLinkRevealed] = useState(false);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [originalTitle, setOriginalTitle] = useState<string | null>(null);
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const showFields = tab === "manuel" || linkRevealed;

  function handleAnalyser() {
    const trimmed = url.trim();
    if (!trimmed) return;
    setNote(null);
    startTransition(async () => {
      const result = await scrapeArticleUrl(trimmed);
      if (result.title) setTitle(result.title);
      setOriginalTitle(result.originalTitle);
      if (result.priceCents !== null) setPrice((result.priceCents / 100).toFixed(2));
      if (result.imageUrl) setImageUrl(result.imageUrl);
      if (!result.title && result.priceCents === null && !result.imageUrl) {
        setNote(
          "Aucune information trouvée automatiquement — complétez les champs ci-dessous.",
        );
      }
      setLinkRevealed(true);
    });
  }

  function tabButtonClass(active: boolean) {
    return `font-heading flex-1 rounded-[14px] px-3 py-3.5 text-base font-bold ${
      active ? "bg-creme text-[#C0512A]" : "bg-transparent text-[#7A6354]"
    }`;
  }

  return (
    <section className="rounded-[28px] border-2 border-[#F2DFC9] bg-white p-7.5">
      {isPending && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#4A3529]/45 p-6">
          <div className="flex max-w-100 flex-col items-center gap-4 rounded-[28px] bg-creme px-8 py-9 text-center">
            <KdovieSpinner className="h-10 w-10" variant="light" />
            <p className="font-heading text-lg font-bold text-[#4A3529]">
              Récupération des informations du cadeau…
            </p>
            <p className="text-[15px] text-[#7A6354]">
              Ça peut prendre quelques secondes. Soyez patient...
            </p>
            <a
              href={CHEMIN_EXTENSION}
              target="_blank"
              rel="noopener noreferrer"
              className="font-heading text-[15px] font-bold text-corail underline decoration-2 underline-offset-2 hover:text-[#C0512A]"
            >
              Trop long ? Installez notre extension →
            </a>
          </div>
        </div>
      )}

      {/* Formulaire à gauche ; encart de l'extension à droite, sur ordinateur
          uniquement (une extension Chrome ne s'installe pas sur mobile). */}
      <div
        className={`grid gap-8 ${surChrome && URL_EXTENSION_CHROME ? "lg:grid-cols-[minmax(0,1fr)_17rem]" : ""}`}
      >
      <div className="min-w-0">
      <h2 className="font-heading mb-4.5 text-[22px] font-bold text-[#4A3529]">
        Ajouter un cadeau
      </h2>

      <div className="mb-5.5 flex max-w-105 gap-2 rounded-[18px] bg-[#F7E7D6] p-1.5">
        <button type="button" onClick={() => setTab("lien")} className={tabButtonClass(tab === "lien")}>
          Par lien
        </button>
        <button
          type="button"
          onClick={() => setTab("manuel")}
          className={tabButtonClass(tab === "manuel")}
        >
          Saisie manuelle
        </button>
      </div>

      <form
        action={createGiftItem}
        className="flex flex-col gap-3.5"
      >
        <input type="hidden" name="event_id" value={eventId} />
        <input type="hidden" name="slug" value={slug} />
        {/* jamais de titre original en saisie manuelle, voir CLAUDE.md */}
        <input
          type="hidden"
          name="original_title"
          value={tab === "lien" ? (originalTitle ?? "") : ""}
        />

        {tab === "lien" && (
          <label className="flex flex-col gap-1.5">
            <span className="font-heading text-base font-bold text-[#4A3529]">
              Lien du produit
            </span>
            <div className="flex flex-wrap gap-3">
              <input
                type="url"
                name="source_url"
                required
                placeholder="https://boutique.fr/produit…"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                className="min-w-65 flex-1 rounded-[18px] border-2 border-[#F2DFC9] bg-creme px-4.5 py-4 text-[17px] text-[#4A3529] outline-none focus:border-corail"
              />
              <button
                type="button"
                onClick={handleAnalyser}
                disabled={isPending || !url.trim()}
                className="font-heading inline-flex items-center gap-2.5 rounded-[18px] bg-corail px-6 py-4 text-base font-bold text-creme hover:bg-[#D45F37] disabled:opacity-60"
              >
                {isPending && <KdovieSpinner className="h-4.5 w-4.5" variant="dark" />}
                {isPending ? "Recherche…" : "Récupérer le cadeau"}
              </button>
            </div>
            {!linkRevealed && (
              <span className="text-[15px] text-[#8A7263]">
                Le titre, le prix et l&apos;image sont remplis automatiquement. Vous pourrez les
                corriger ensuite.
              </span>
            )}
          </label>
        )}

        {note && (
          <div className="rounded-[14px] border-2 border-[#F2DFC9] bg-[#F7E7D6] px-4 py-3.5 text-[15px] leading-relaxed text-[#7A6354]">
            <p>{note}</p>
            <p className="mt-1.5">
              Sur les sites qui bloquent la récupération automatique,{" "}
              <a
                href={CHEMIN_EXTENSION}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-corail underline decoration-2 underline-offset-2 hover:text-[#C0512A]"
              >
                notre extension navigateur
              </a>{" "}
              lit la page directement — un clic, et le cadeau est ajouté.
            </p>
          </div>
        )}

        {showFields && (
          <>
            <label className="flex flex-col gap-1.5">
              <span className="font-heading text-base font-bold text-[#4A3529]">Titre</span>
              <input
                type="text"
                name="title"
                required
                placeholder="Titre du cadeau"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="rounded-[18px] border-2 border-[#F2DFC9] bg-creme px-4.5 py-4 text-[17px] text-[#4A3529] outline-none focus:border-corail"
              />
            </label>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="font-heading text-base font-bold text-[#4A3529]">Prix</span>
                <input
                  type="text"
                  name="price"
                  placeholder="ex. 45 €"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  className="rounded-[18px] border-2 border-[#F2DFC9] bg-creme px-4.5 py-4 text-[17px] text-[#4A3529] outline-none focus:border-corail"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-heading text-base font-bold text-[#4A3529]">
                  Adresse de l&apos;image{" "}
                  <span className="text-sm font-medium text-[#8A7263]">— facultatif</span>
                </span>
                <input
                  type="url"
                  name="image_url"
                  value={imageUrl}
                  onChange={(event) => setImageUrl(event.target.value)}
                  className="rounded-[18px] border-2 border-[#F2DFC9] bg-creme px-4.5 py-4 text-[17px] text-[#4A3529] outline-none focus:border-corail"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-heading text-base font-bold text-[#4A3529]">
                Quelques précisions{" "}
                <span className="text-sm font-medium text-[#8A7263]">— facultatif</span>
              </span>
              <textarea
                name="description"
                rows={2}
                placeholder="Taille, couleur, modèle…"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="resize-y rounded-[18px] border-2 border-[#F2DFC9] bg-creme px-4.5 py-4 text-[17px] text-[#4A3529] outline-none focus:border-corail"
              />
            </label>

            <SubmitButton />
          </>
        )}
      </form>
      </div>

      {surChrome && URL_EXTENSION_CHROME && (
      <aside
        aria-labelledby="encart-extension-titre"
        className="hidden self-start rounded-[22px] bg-[#FDF2DA] p-5 lg:block"
      >
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[14px] bg-white">
          <svg viewBox="0 0 56 56" fill="none" aria-hidden="true" className="h-7 w-7">
            <rect x="10" y="24" width="36" height="22" rx="2" fill="#E8734A" />
            <rect x="7" y="16" width="42" height="10" rx="2" fill="#F5B942" />
            <rect x="25" y="16" width="6" height="30" fill="#FFF8F0" />
            <path d="M28 16C28 16 20 16 17 12C15 9.5 17 6 20 6C24 6 28 12 28 16Z" fill="#8BA888" />
            <path d="M28 16C28 16 36 16 39 12C41 9.5 39 6 36 6C32 6 28 12 28 16Z" fill="#8BA888" />
          </svg>
        </div>
        <h3
          id="encart-extension-titre"
          className="font-heading mb-1.5 text-[17px] font-bold text-[#4A3529]"
        >
          Plus rapide : l&apos;extension Chrome
        </h3>
        <p className="mb-4 text-[14px] leading-relaxed text-[#6B5446]">
          Depuis la page du produit, un clic sur l&apos;icône Kdovie et le cadeau
          s&apos;ajoute à votre liste. Même sur les sites qui bloquent la récupération
          par lien.
        </p>
        {URL_EXTENSION_CHROME && (
          <a
            href={URL_EXTENSION_CHROME}
            target="_blank"
            rel="noopener noreferrer"
            className="font-heading mb-2.5 flex w-full items-center justify-center rounded-2xl bg-orange-fonce px-4 py-3 text-[15px] font-bold text-creme hover:bg-orange-fonce-survol focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-jaune focus-visible:ring-offset-2"
          >
            Ajouter à Chrome
          </a>
        )}
        <a
          href={CHEMIN_EXTENSION}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-center text-[14px] font-semibold text-[#B34A25] underline decoration-2 underline-offset-2 hover:text-[#9C3F1F]"
        >
          En savoir plus
        </a>
      </aside>
      )}
      </div>
    </section>
  );
}
