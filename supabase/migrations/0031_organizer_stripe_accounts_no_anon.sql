-- Fermeture de l'accès anonyme à organizer_stripe_accounts (28 novembre 2026).
-- La migration 0010 voulait n'ouvrir que payouts_enabled à anon, mais le
-- privilège SELECT de table accordé par défaut à anon n'avait jamais été
-- retiré : un visiteur anonyme pouvait lire stripe_account_id (et les autres
-- colonnes) de tous les organisateurs. La page publique /liste/[slug] lit
-- désormais payouts_enabled avec le client service_role côté serveur : anon
-- n'a plus besoin d'aucun accès à cette table.
drop policy if exists "organizer_stripe_accounts_select_public_payouts_enabled"
  on public.organizer_stripe_accounts;

revoke all on public.organizer_stripe_accounts from anon;
