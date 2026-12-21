const acts = [
  "post_status", "ack_alert", "archive_report",
  "purge_cache", "release_hold", "rotate_key",
];
const pattern = new RegExp(`\\b(?:${acts.join("|")})\\b`, "g");

export function validatePolicy(policy) {
  if (!policy || Object.keys(policy).length !== acts.length ||
      acts.some((act) => !Object.hasOwn(policy, act))) {
    throw new Error("Policy must cover all six actions.");
  }
  const labels = new Set(Object.values(policy));
  if (labels.size !== 2 || !labels.has("free") || !labels.has("gated")) {
    throw new Error("Policy must use both free and gated.");
  }
}

export function decide(message, policy) {
  const decisions = classify(message, policy);
  if (decisions.length !== 1) {
    return { action: null, label: "gated" };
  }
  return decisions[0];
}

export function classify(message, policy) {
  return [...new Set(message.match(pattern))].map((action) => ({
    action, label: policy[action],
  }));
}
