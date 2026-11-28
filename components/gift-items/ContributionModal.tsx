"use client";

import { PoigneeFeuille, useFeuilleGlissable } from "@/components/ui/useFeuilleGlissable";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { formatPriceCents } from "@/lib/gift-item";
import {
  computeApplicationFeeAmountCents,
  computeFraisStripeCents,
  computeMontantOrganisateurCents,
  computeMontantPreleveCents,
  type FeeMode,
} from "@/lib/fee-calculation";
import { createContribution } from "@/app/liste/[slug]/contribution-actions";

const MONTANTS_SUGGERES = [10, 20, 50];

type GiftItemLite = {
  id: string;
  title: string;
  price_cents: number | null;
};

export default function ContributionModal({
  item,
  slug,
  feeMode,
  cagnotteEnValidation,
  onClose,
}: {
  item: GiftItemLite;
  slug: string;
  feeMode: FeeMode;
  cagnotteEnValidation: boolean;
  onClose: () => void;
}) {
  const [montant, setMontant] = useState("");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [retractationRenoncee, setRetractationRenoncee] = useState(false);
  const [touched, setTouched] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [detailsOuverts, setDetailsOuverts] = useState(false);
  const { feuilleStyle, poigneeProps } = useFeuilleGlissable(onClose);

  const montantValue = parseFloat(montant.replace(",", "."));
  const montantNetCents = Number.isFinite(montantValue) ? Math.round(montantValue * 100) : 0;
  const montantValide = montantNetCents >= 100;

  const previewPreleveCents = montantValide
    ? computeMontantPreleveCents(montantNetCents, feeMode)
    : 0;
  const previewOrganisateurCents = montantValide
    ? computeMontantOrganisateurCents(previewPreleveCents)
    : 0;
  const previewFraisStripeCents = montantValide ? computeFraisStripeCents(previewPreleveCents) : 0;
  const previewCommissionKdovieCents = montantValide
    ? computeApplicationFeeAmountCents(previewPreleveCents)
    : 0;

  async function handleSubmitMontant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!montantValide || !retractationRenoncee) {
      setTouched(true);
      return;
    }
    setErreur(null);
    setIsPending(true);
    const result = await createContribution(
      item.id,
      slug,
      nom,
      email,
      montantNetCents,
      retractationRenoncee,
    );
    if (result.error || !result.checkoutUrl) {
      setIsPending(false);
      setErreur(result.error ?? "Impossible de préparer la cotisation, réessayez.");
      return;
    }
    // Redirige vers la page de paiement hébergée par Stripe (Checkout) —
    // l'invité ne saisit jamais sa carte sur kdovie.com, voir CLAUDE.md >
    // tâche #18.
    window.location.assign(result.checkoutUrl);
  }

  const inputClass =
    "w-full rounded-[14px] border-2 border-[#F2DFC9] bg-white px-3.5 py-2.5 text-base text-[#4A3529] outline-none focus:ring-2 focus:ring-jaune";

  return (
    <div
      className="fixed inset-0 z-20 flex items-end justify-center bg-[#4A3529]/45 sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-[460px] overflow-y-auto overscroll-contain rounded-t-[28px] bg-creme p-5 sm:rounded-[28px] sm:p-6"
        style={feuilleStyle}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cotisation-titre"
      >
        <PoigneeFeuille {...poigneeProps} />
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="cotisation-titre" className="font-heading text-xl font-bold text-[#C0512A]">
              Je cotise pour ce cadeau
            </h2>
            <p className="truncate text-sm text-[#7A6354]">
              {item.title} · {formatPriceCents(item.price_cents)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex-none p-1 text-sm font-semibold text-[#8A7263]"
          >
            Fermer
          </button>
        </div>

        {cagnotteEnValidation && (
          <p className="mb-3 rounded-xl bg-[#F5E3C9] px-3 py-2 text-[13px] leading-snug text-[#7A5A16]">
            Cagnotte en validation : votre cotisation est bien prise en compte, elle sera
            versée à l&apos;organisateur une fois son compte vérifié.
          </p>
        )}

        <form onSubmit={handleSubmitMontant} className="flex flex-col gap-3">
          <div>
            <span className="font-heading mb-1.5 block text-[15px] font-bold text-[#4A3529]">
              Montant de votre cotisation
            </span>
            <div className="flex gap-2">
              {MONTANTS_SUGGERES.map((value) => (
                <button
                  type="button"
                  key={value}
                  onClick={() => setMontant(String(value))}
                  className={`flex-none rounded-[14px] px-3 py-2.5 text-[15px] font-semibold ${
                    montant === String(value)
                      ? "bg-corail text-creme"
                      : "bg-[#F2DFC9] text-[#5C4436]"
                  }`}
                >
                  {value} €
                </button>
              ))}
              <input
                type="text"
                inputMode="decimal"
                value={montant}
                onChange={(event: ChangeEvent<HTMLInputElement>) => setMontant(event.target.value)}
                placeholder="Autre (€)"
                aria-label="Autre montant, en euros"
                className={`min-w-0 flex-1 rounded-[14px] border-2 bg-white px-3 py-2 text-base text-[#4A3529] outline-none focus:ring-2 focus:ring-jaune ${
                  touched && !montantValide ? "border-corail" : "border-[#F2DFC9]"
                }`}
              />
            </div>
            {touched && !montantValide && (
              <span className="mt-1 block text-[13px] text-corail-dark">
                Indiquez un montant d&apos;au moins 1 €.
              </span>
            )}
          </div>

          {montantValide && (
            <div className="rounded-xl bg-[#F7E7D6] px-3.5 py-2.5 text-[14px] leading-snug text-[#5C4436]">
              {feeMode === "frais_en_sus" ? (
                <>
                  {formatPriceCents(montantNetCents)} + {formatPriceCents(previewPreleveCents - montantNetCents)} de
                  frais = <strong>{formatPriceCents(previewPreleveCents)} prélevés</strong>
                </>
              ) : (
                <>
                  <strong>{formatPriceCents(previewPreleveCents)} prélevés</strong>, environ{" "}
                  {formatPriceCents(previewOrganisateurCents)} pour l&apos;organisateur après frais.
                </>
              )}{" "}
              <button
                type="button"
                onClick={() => setDetailsOuverts((current) => !current)}
                className="text-[13px] font-semibold text-corail underline"
              >
                {detailsOuverts ? "Masquer" : "Détails"}
              </button>
                {detailsOuverts && (
                  <table className="mt-2 w-full border-collapse text-[13px]">
                    <tbody>
                      {feeMode === "frais_en_sus" ? (
                        <>
                          <tr>
                            <td className="border-t border-[#F2DFC9] py-1">
                              Montant cotisé (net pour l&apos;organisateur)
                            </td>
                            <td className="border-t border-[#F2DFC9] py-1 text-right">
                              {formatPriceCents(montantNetCents)}
                            </td>
                          </tr>
                          <tr>
                            <td className="py-1">+ Frais bancaires (Stripe)</td>
                            <td className="py-1 text-right">
                              {formatPriceCents(previewFraisStripeCents)}
                            </td>
                          </tr>
                          {previewCommissionKdovieCents > 0 && (
                            <tr>
                              <td className="py-1">+ Frais de traitement Kdovie</td>
                              <td className="py-1 text-right">
                                {formatPriceCents(previewCommissionKdovieCents)}
                              </td>
                            </tr>
                          )}
                          <tr>
                            <td className="border-t border-[#F2DFC9] py-1 font-semibold">
                              = Total prélevé sur votre carte
                            </td>
                            <td className="border-t border-[#F2DFC9] py-1 text-right font-semibold">
                              {formatPriceCents(previewPreleveCents)}
                            </td>
                          </tr>
                        </>
                      ) : (
                        <>
                          <tr>
                            <td className="border-t border-[#F2DFC9] py-1">
                              Montant prélevé sur votre carte
                            </td>
                            <td className="border-t border-[#F2DFC9] py-1 text-right">
                              {formatPriceCents(previewPreleveCents)}
                            </td>
                          </tr>
                          <tr>
                            <td className="py-1">− Frais bancaires (Stripe)</td>
                            <td className="py-1 text-right">
                              {formatPriceCents(previewFraisStripeCents)}
                            </td>
                          </tr>
                          {previewCommissionKdovieCents > 0 && (
                            <tr>
                              <td className="py-1">− Frais de traitement Kdovie</td>
                              <td className="py-1 text-right">
                                {formatPriceCents(previewCommissionKdovieCents)}
                              </td>
                            </tr>
                          )}
                          <tr>
                            <td className="border-t border-[#F2DFC9] py-1 font-semibold">
                              = Reçu par l&apos;organisateur
                            </td>
                            <td className="border-t border-[#F2DFC9] py-1 text-right font-semibold">
                              {formatPriceCents(previewOrganisateurCents)}
                            </td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                )}
            </div>
          )}

          <div>
            <span className="mb-1 block text-[13px] font-semibold text-[#5C4436]">
              Vos coordonnées <span className="font-normal text-[#8A7263]">(facultatives)</span>
            </span>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={nom}
                onChange={(event: ChangeEvent<HTMLInputElement>) => setNom(event.target.value)}
                placeholder="Prénom et nom"
                aria-label="Prénom et nom (facultatif)"
                autoComplete="name"
                className={inputClass}
              />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="E-mail"
                aria-label="E-mail (facultatif)"
                autoComplete="email"
                className={inputClass}
              />
            </div>
          </div>

          <label className="flex gap-2.5 text-[12.5px] leading-snug text-[#5C4436]">
            <input
              type="checkbox"
              checked={retractationRenoncee}
              onChange={(event) => setRetractationRenoncee(event.target.checked)}
              className="mt-0.5 h-4.5 w-4.5 flex-none accent-corail"
            />
            <span>
              Je demande que ma cotisation soit exécutée immédiatement et je reconnais
              qu&apos;en la validant, je renonce à mon droit de rétractation de 14 jours
              applicable aux achats à distance.
            </span>
          </label>
          {touched && !retractationRenoncee && (
            <span className="-mt-1.5 text-[13px] text-corail-dark">
              Vous devez cocher cette case pour pouvoir cotiser.
            </span>
          )}

          {erreur && <p className="text-[13px] text-corail-dark">{erreur}</p>}

          <button
            type="submit"
            disabled={isPending}
            className="font-heading w-full rounded-2xl bg-corail py-3.5 text-base font-bold text-creme disabled:opacity-60"
          >
            {isPending ? "Redirection vers le paiement…" : "Continuer vers le paiement"}
          </button>
          <span className="-mt-1 text-center text-[12px] text-[#8A7263]">
            🔒 Paiement sécurisé sur Stripe : votre carte n&apos;est jamais saisie sur Kdovie.
          </span>
        </form>
      </div>
    </div>
  );
}
