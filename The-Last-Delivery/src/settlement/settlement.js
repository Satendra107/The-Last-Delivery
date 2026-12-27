// Settlement progression rules. Pure functions: reputation is worked out from the list of
// completed deliveries, so a delivery can never count twice.

/** Reputation one delivery of `contract` earns with `settlement`. */
export function reputationFor(settlement, contract) {
  if (!contract) return 0;
  const value = settlement.reputation[contract.cargoType] ?? 0;
  if (settlement.places.includes(contract.destination)) return value;
  if (settlement.places.includes(contract.origin)) return Math.round(value * settlement.reputation.outbound);
  return 0;
}

/**
 * The settlement's current state.
 * `completed` is the delivery log, `claimed` the stage numbers already rewarded.
 */
export function progressOf(settlement, completed, contractsById, claimed = []) {
  let reputation = 0;
  let completedDeliveries = 0;
  for (const entry of completed) {
    const gain = reputationFor(settlement, contractsById.get(entry.id));
    if (!gain) continue;
    reputation += gain;
    completedDeliveries += 1;
  }

  const reached = settlement.stages.filter((stage) => reputation >= stage.at).length;
  // A stage once reached is never taken away, even if the thresholds are retuned.
  const restorationLevel = Math.min(settlement.stages.length, Math.max(reached, 0, ...claimed));
  const open = settlement.stages.slice(0, restorationLevel);

  return {
    id: settlement.id,
    reputation,
    restorationLevel,
    unlocked: settlement.unlocked,
    completedDeliveries,
    facilities: open.flatMap((stage) => stage.facilities),
    areas: open.flatMap((stage) => (stage.area ? [stage.area] : [])),
    next: settlement.stages[restorationLevel] ?? null,
  };
}
