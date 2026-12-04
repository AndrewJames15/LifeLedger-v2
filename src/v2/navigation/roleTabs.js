/** Route declarations only. DO NOT mount these until Phase 6 authorization checks. */
export const ROLE_TAB_NAMES = Object.freeze({
  personal:['Home','Profile'],
  resident:['Home','HOA','Shuttle','Contacts','Profile'],
  guard:['Scan','Inside','Passes','Incidents','Profile'],
});
/** These are presentation names, not permissions or trusted membership data. */
export function tabsForVerifiedRole(role) {
  return ROLE_TAB_NAMES[role]||[];
}
