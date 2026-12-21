// Shared state and helpers of the test runner and its scenarios.

// Messages received by the local SMTP sink, raw.
export const courriels = [];

// Items a node sent on one of its outputs (0 = main or "true", 1 = "false").
export function sortie(runData, noeud, branche = 0) {
  return runData[noeud]?.[0]?.data?.main?.[branche]?.map((i) => i.json) ?? [];
}
