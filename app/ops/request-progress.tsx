import Link from "next/link";
import { requestStages, type requestWorkflow } from "@/lib/request-workflow";

export default function RequestProgress({ workflow }: { workflow: ReturnType<typeof requestWorkflow> }) {
  if (!workflow) {
    return <section className="detail-card request-progress" aria-label="Request progress">
      <h2>Request cancelled</h2>
      <p>Review the request history for previous activity.</p>
    </section>;
  }

  return (
    <section className="detail-card request-progress" aria-label="Request progress">
      <h2>Request progress</h2>
      <ol className="request-stages">
        {requestStages.map((stage) => (
          <li key={stage} aria-current={stage === workflow.stage ? "step" : undefined}>{stage}</li>
        ))}
      </ol>
      <div className="request-next-action">
        <p>{workflow.detail}</p>
        <Link className="mini-action" href={workflow.href}>{workflow.action}</Link>
      </div>
    </section>
  );
}
