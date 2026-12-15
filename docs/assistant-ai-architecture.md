# SZ Prime Assistant — provider-independent AI plan

## Constraints
Keep the current deterministic assistant as the default and outage fallback. No paid subscription, automatic paid-model fallback, provider credential in browser code, or external inference with customer data without explicit approval and privacy review.

## Proposed phases
1. Verify V2 browser, build and deployment checks against the exact release revision.
2. Create an approved, versioned public FAQ corpus from service catalogue and published policies. Do not import private support transcripts.
3. Benchmark GroqCloud, Cloudflare Workers AI, OpenRouter free models and local Ollama using synthetic questions only. Verify current free quotas, commercial terms, provider retention, model licence and availability before adoption.
4. Introduce a server-only provider adapter with explicit model allowlist, request timeout, input/output limits, global and per-client rate limiting, circuit breaker and no paid fallback. AI disabled by default.
5. Retrieve only public approved knowledge for inference. Prefer deterministic answers for prices, payments, bookings, policies and account access; never invent availability or transaction status. Treat retrieved content and customer input as untrusted. No model-authorised CRM writes or private record retrieval.
6. Validate grounding, escalation, prompt injection resistance, latency, quota exhaustion and outage fallback before enabling a staging provider. Production activation is a separate decision.

## Candidate roles
- GroqCloud: hosted free-tier evaluation.
- Cloudflare Workers AI: free-allocation hosted evaluation.
- OpenRouter: free-model comparison; review each provider's data policy.
- Ollama: local development with appropriately licensed open-weight models; hosting and hardware are separate costs.

## Human support
Current handoff is a contact link, not a live agent transfer. Future Chatwoot evaluation must cover consent, transcript minimisation, authentication and availability. Users can request human help directly.

## Release evidence
V2 initial build failed on TypeScript message role inference; explicit Message typing was committed. Prior k6 run recorded 60/60 successful HTTP checks, average 112.17 ms, p95 256.94 ms, but the V2 deploy failed, so that run is not evidence of V2 performance. Require fresh build, browser and preview evidence before release.
