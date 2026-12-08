export type AdjustmentCase = { id: string; payment_id: string; kind: string; amount: number | string; case_reference: string; reason: string; created_at: string };
export type AdjustmentEvent = { id: number; case_id: string; status: string; evidence_reference: string; note: string; recorded_at: string; recorded_by: string };

export function adjustmentSummary(cases: AdjustmentCase[], events: AdjustmentEvent[]) {
  const latest = new Map<string, AdjustmentEvent>();
  for (const event of events) if (!latest.has(event.case_id) || latest.get(event.case_id)!.id < event.id) latest.set(event.case_id, event);
  const rows = cases.map(c => ({ ...c, latest: latest.get(c.id), history: events.filter(e => e.case_id === c.id).sort((a,b) => b.id-a.id) }));
  const sum = (kind: string, statuses: string[]) => rows.filter(c => c.kind === kind && statuses.includes(c.latest?.status ?? ""))
    .reduce((total,c) => total + Math.round(Number(c.amount)*100),0);
  return { rows, confirmedRefundCents: sum("refund",["confirmed"]), reservedRefundCents: sum("refund",["requested","approved","processing"]),
    disputedCents: sum("dispute",["open"]), lostDisputeCents: sum("dispute",["lost"]) };
}

export function adjustmentTransitions(kind: string, status: string): string[] {
  if (kind === "dispute") return status === "open" ? ["won","lost"] : [];
  if (kind !== "refund") return [];
  return ({ requested:["approved","cancelled"], approved:["processing","cancelled"], processing:["confirmed","failed"] } as Record<string,string[]>)[status] ?? [];
}
