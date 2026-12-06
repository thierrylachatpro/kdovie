// Remplace, sur les cadeaux existants, les liens courts Amazon (amzn.eu,
// amzn.to, a.co) par l'adresse produit amazon.fr résolue, pour que le lien
// partenaire s'applique. Voir CLAUDE.md > "Liens courts Amazon".
// source_url n'est pas verrouillée par le trigger protect_gift_item_mode :
// les cadeaux déjà réservés ou en cagnotte sont aussi corrigés.
//
// Usage (depuis la racine du projet, lit .env.local) :
//   npx tsx scripts/resoudre-liens-courts-amazon.ts             (simulation)
//   npx tsx scripts/resoudre-liens-courts-amazon.ts --confirm   (applique)
//
// Attention : .env.local pointe sur la PROD.

import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { isAmazonShortLink, resolveAmazonShortLink } from "../lib/amazon-short-link";

const confirm = process.argv.includes("--confirm");

const env: Record<string, string> = {};
for (const line of readFileSync(".env.local", "utf-8").split("\n")) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY manquants.");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });

async function main() {
  console.log(`Base : ${url} — ${confirm ? "APPLICATION" : "simulation (rien n'est modifié)"}\n`);

  const { data, error } = await supabase
    .from("gift_items")
    .select("id, title, source_url")
    .or("source_url.ilike.%amzn.eu%,source_url.ilike.%amzn.to%,source_url.ilike.%a.co/%");
  if (error) throw error;

  const cibles = (data ?? []).filter((g) => g.source_url && isAmazonShortLink(g.source_url));
  console.log(`${cibles.length} cadeau(x) avec un lien court Amazon.\n`);

  let corriges = 0;
  let echecs = 0;
  for (const g of cibles) {
    const resolu = await resolveAmazonShortLink(g.source_url!);
    if (!resolu) {
      echecs++;
      console.log(`ÉCHEC  ${g.id}  ${g.source_url}  (${g.title})`);
      continue;
    }
    console.log(`${g.source_url}  →  ${resolu}  (${g.title})`);
    if (confirm) {
      const { error: errMaj } = await supabase
        .from("gift_items")
        .update({ source_url: resolu })
        .eq("id", g.id);
      if (errMaj) {
        echecs++;
        console.log(`  erreur de mise à jour : ${errMaj.message}`);
        continue;
      }
    }
    corriges++;
  }

  console.log(`\n${confirm ? "Corrigés" : "À corriger"} : ${corriges}, échecs : ${echecs}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
