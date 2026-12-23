/**
 * The one rule for who may see the catalog: a PRO subscriber or an admin. The tier guard, the session check and every
 * `isActivated` the API returns all go through here, so they can never disagree.
 */
export function hasPremiumAccess(user: { tier?: string | null; role?: string | null } | null | undefined): boolean {
  return !!user && (user.tier === 'PRO' || user.role === 'ADMIN');
}
