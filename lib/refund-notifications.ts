export type RefundNotice = {
  id:string; event_id:string; refund_id:string; checkout_reference:string; mode:string; outcome:string;
  amount_cents:number; currency:string; refundable_amount_cents:number|null; occurred_at:string; received_at:string;
  body_hash:string; payment_id:string|null; match_issue:string;
};

export function reviewRefundNotifications(notices:RefundNotice[]) {
  const events=new Map<string,Set<string>>(); const refunds=new Map<string,Set<string>>();
  for(const n of notices) {
    const eventKey=`${n.mode}:${n.event_id}`; const refundKey=`${n.mode}:${n.refund_id}`;
    if(!events.has(eventKey)) events.set(eventKey,new Set());
    events.get(eventKey)!.add(n.body_hash);
    if(!refunds.has(refundKey)) refunds.set(refundKey,new Set());
    refunds.get(refundKey)!.add(`${n.outcome}:${n.amount_cents}:${n.checkout_reference}`);
  }
  // Evidence rows are never summed into refunds. Repeated/out-of-order outcomes
  // need comparison against the manual register and provider, not last-write-wins.
  return notices.map(n=>({...n, warnings:[
    n.match_issue,
    ...((events.get(`${n.mode}:${n.event_id}`)?.size??0)>1?["Conflicting bodies for one event ID"]:[]),
    ...((refunds.get(`${n.mode}:${n.refund_id}`)?.size??0)>1?["Conflicting outcomes or details for one refund ID"]:[]),
    "Compare with the manual refund register before recording another adjustment",
  ]}));
}
