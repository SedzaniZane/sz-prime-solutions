# SZ Prime Solutions — Domain, DNS and Netlify Integration

**Date:** 8 December 2026  
**Company:** SZ Prime Solutions (Pty) Ltd  
**Domain:** `szprimesolutions.co.za`  
**Status:** Public resolver shows Cloudflare nameservers and Netlify DNS destinations; Netlify project selection, HTTPS and public release remain pending.

**Reviewed:** 8 December 2026, approximately 23:15 SAST. This record combines the owner-supplied handover with bounded read-only checks; it does not authorise infrastructure changes.

## 1. Purpose and scope

This document consolidates the visible conversation, screenshots, configuration decisions, troubleshooting and remaining actions into a technical handover. It is a structured record rather than a verbatim transcript; some intervening chat messages are unavailable. The original handover did not perform live verification. The later public DNS and HTTP observations are recorded below and are limited to the stated resolver and execution environment.

The objective is to connect the company's newly registered domain to its existing Netlify application, using Cloudflare Free for authoritative DNS while retaining Domains.co.za as registrar and avoiding additional DNS or hosting subscription costs.

## 2. Cloudflare account discovery

- An existing Cloudflare account was confirmed through the owner-supplied dashboard evidence. The account login is kept outside this public repository.
- Workers & Pages displayed **No projects found**.
- Zero Trust appeared in recent navigation, but this does not establish that a Zero Trust deployment exists.
- The possible historical connection to the Agent Garage/Shgitana application was raised but not confirmed.
- GitHub integration was discussed as a possibility; a new account or GitHub sign-in is not required for DNS configuration, and no new integration was confirmed.
- Cloudflare Registrar returned **TLD is not supported** for `.co.za`. This prevents registration through that interface, not use of Cloudflare DNS for an externally registered domain.

## 3. Domain registration

| Item | Recorded value |
|---|---|
| Registrar | Domains.co.za |
| Domain | szprimesolutions.co.za |
| Registration date | 8 December 2026 |
| Expiry date shown | 8 December 2027 |
| Registration status | Active |
| Auto-renewal | Enabled |
| Domain lock | Unlocked in the screenshot |
| DNSSEC | Disabled during migration |
| Optional registrar domain protection | Off; R69/year displayed |

The supplied transcript reports a renewal reminder for 1 December 2027; its current automation state has not been checked. The private paid invoice covers 8 December 2026 through 7 December 2027, while the supplied dashboard record lists 8 December 2027. Confirm the registrar renewal due date and act before the earlier date. The invoice and billing identifiers remain private. The transcript records an initial R99 payment and a quoted R119 renewal, subject to confirmation at renewal; this domain purchase is a specific owner-approved exception to the R0 hosting/DNS subscription constraint. No Google Workspace subscription or paid hosting upgrade is approved. Domain registration remains with Domains.co.za; changing nameservers is not a registrar transfer.

## 4. Cloudflare onboarding

The existing domain was added through Cloudflare's domain onboarding rather than the registration interface. The Free plan ($0) was selected. The dashboard offered AI search, training and agent policies, bot preference synchronisation and site insights. The screenshot showed allow settings and enabled toggles, but their final saved state was not independently verified.

The automatic DNS scan initially returned zero records. The registrar's DNS management page was inspected manually.

### Original DNS records

| Type | Host | Value | TTL |
|---|---|---|---|
| A | @ | 169.239.219.58 | 600 seconds |
| CNAME | www | szprimesolutions.co.za | 600 seconds |

These records were initially reproduced in Cloudflare with DNS-only status to preserve the existing configuration while preparing the migration. No MX records were visible. The original IP was a temporary destination for this migration; its actual hosting role was not verified.

Cloudflare warned that DNS-only records do not provide its HTTP proxy protection. The decision was to defer proxying during external DNS verification.

## 5. Nameserver migration

The original registrar nameservers were:

```text
ns1.tld-ns.net
ns2.tld-ns.com
ns3.tld-ns.net
ns4.tld-ns.com
```

They were replaced in Domains.co.za with the exact assigned Cloudflare nameservers:

```text
javier.ns.cloudflare.com
rayne.ns.cloudflare.com
```

Procedure: open domain management, edit Nameservers, disable the registrar's own nameserver option, enter the two Cloudflare nameservers, clear the remaining fields, and save. The subsequent screenshot confirmed the two new values. DNSSEC was already disabled.

In Cloudflare, the nameserver update was acknowledged and a verification check initiated. The dashboard reported that it was waiting for registrar propagation, typically 1–2 hours and potentially up to 24 hours. A subsequent Google Public DNS query returned both assigned Cloudflare nameservers. This is one recursive resolver observation, not a registry/authoritative trace or proof that every cache has refreshed; Cloudflare dashboard Active status remains unchecked.

## 6. Netlify application configuration

The supplied team-level Domains screenshot showed zero domains. That observation does not establish where the custom domain is attached; inspect the individual project domain settings. The Netlify DNS documentation supplied in the chat describes delegation to Netlify DNS, which is not the selected architecture.

The owner-supplied handover records this navigation in the Netlify interface (confirm project identity first):

1. Open the existing `sz-prime-solutions` application.
2. Select **Manage**.
3. Open **Name and address**.
4. Under **Domains**, select **Add a domain**.
5. Enter `szprimesolutions.co.za` and complete the prompts.
6. Open **How to point it** to obtain the external DNS requirements.

Netlify showed the apex as primary and `www.szprimesolutions.co.za` as an additional address redirecting to the primary domain. Both were waiting for DNS verification.

Netlify recommended an ALIAS, ANAME or flattened CNAME to `apex-loadbalancer.netlify.com`, with `75.2.60.5` as the fallback A record. It also recommended using www as the primary domain for its CDN advantages. The apex remained primary in the visible configuration; changing it is a future decision.

## 7. DNS conflict and resolution

An attempt to create an apex CNAME while an apex A record already existed produced the Cloudflare error that an A, AAAA or CNAME record with the same host already exists. The old apex A record was replaced, and the www record was updated to the Netlify application hostname.

### DNS configuration reported in the supplied handover

| Type | Name | Target | Proxy | TTL |
|---|---|---|---|---|
| CNAME | @ | apex-loadbalancer.netlify.com | DNS only | Auto |
| CNAME | www | sz-prime-solutions.netlify.app | DNS only | Auto |

Cloudflare supports apex CNAME flattening. Do not add the fallback A record alongside the apex CNAME. The handover reports that the final screenshot showed both records as DNS only and the Cloudflare zone pending activation. The current public www CNAME matches the table, but its target differs from the accepted application; do not treat that destination as approved for cutover until the Netlify project attachment is reconciled.

## 8. Architecture

```mermaid
flowchart TD
    R[Domains.co.za — registrar and renewal] -->|Delegates DNS| C[Cloudflare Free — authoritative DNS]
    C -->|Apex flattened CNAME| N[Netlify — application hosting]
    C -->|WWW CNAME| N
    G[GitHub — source repository] -.->|Deployment workflow| N
    U[Website visitors] -->|HTTPS after verification| N
```

The diagram describes the intended architecture, not a verified production deployment. With DNS-only records, HTTP traffic goes directly to Netlify rather than through Cloudflare's reverse proxy.

Repository previously used for the ecosystem: https://github.com/SedzaniZane/sz-prime-solutions

## 9. Production release blocker

The Netlify dashboard showed **Not published yet**, and several deployments showed **Didn't go live / Deploy failed**. The screenshots also showed a private preview at `sz-prime-solutions-sd53.netlify.app`, distinct from the configured production hostname `sz-prime-solutions.netlify.app`.

Two Netlify integrations were observed during repository acceptance: the working `sz-prime-solutions-sd53` application and the separate `sz-prime-solutions` integration with failed checks. See [Netlify acceptance](../netlify-acceptance-2026-12-08.md). The earlier PR #31/#32 failures must be attributed to the correct project; they do not establish that every Netlify deployment failed. The handover points www and the custom-domain settings to the unsuffixed hostname, while the tested application uses the sd53 hostname. Current project IDs, domain attachment and publication state require signed-in inspection before choosing a destination. Do not rename, delete, publish or move domains merely to make these names match.

Next action: inspect both project identities, confirm the intended host and its latest successful deploy, then plan any custom-domain reassignment and www DNS change together. Retain the private gate until the public-release review is complete. After successful cutover, stop redundant builds on the unused integration to protect the free allowance.

### Read-only observations on 8 December 2026

Google Public DNS returned status 0 for each query:

| Query | Answer observed |
|---|---|
| Apex NS | `javier.ns.cloudflare.com`, `rayne.ns.cloudflare.com` |
| Apex A | `99.83.231.61`, `75.2.60.5` |
| www CNAME | `sz-prime-solutions.netlify.app` |

HTTPS HEAD requests from the execution environment returned 503 for apex/www, 404 for the unsuffixed Netlify hostname, and 401 for the sd53 hostname. These responses passed through an intermediary reporting `server: envoy`; they do not independently prove origin status, certificate issuance or an outage. The browser separately displayed Netlify's private-site gate for the sd53 operations URL. No certificate-chain inspection, authoritative DNS trace or dashboard verification was completed. The Netlify and Cloudflare connectors had no active connections, and the available Netlify browser session was at the sign-in gate.

A read-only repository check of main commit `abf998388c7c03f80071523c0192aff984a4d3dd` also showed a failed Supabase Preview check reporting remote migration versions absent locally. Treat that as a separate deployment-integration investigation; no database migration repair or schema mutation was performed for this documentation work.

A working private deployment is not a completed public cutover. DNS activation alone cannot fix build failures or publish a private application.

The preview included simulated payment/refund adjustment activity. The visible notes indicated sandbox testing and no real refund or money transfer. No production payment changes were authorised by this DNS work.

## 10. Handover checklist

- [x] Confirm existing Cloudflare account.
- [x] Register domain through Domains.co.za.
- [x] Enable auto-renewal (shown enabled).
- [x] Add domain to Cloudflare Free.
- [x] Inspect original DNS records.
- [x] Replace registrar nameservers with Cloudflare assignments.
- [x] Add custom domain to Netlify application.
- [x] Resolve conflicting apex records and configure final CNAMEs.
- [ ] Confirm Cloudflare zone status is Active.
- [x] Observe assigned nameservers, apex addresses and www CNAME through Google Public DNS; wider/authoritative verification remains pending.
- [ ] Reconcile the two Netlify project identities and custom-domain attachment before changing DNS or publishing.
- [ ] Confirm Netlify verifies apex and www.
- [ ] Inspect failed deployment logs and resolve release blockers.
- [ ] Confirm intended production build and public/private access settings before publishing.
- [ ] Confirm Netlify HTTPS certificate provisioning and redirects.
- [ ] Test public website, authentication and authorised application workflows.
- [ ] Decide whether to retain apex primary or use www as primary.
- [ ] Review Cloudflare proxy compatibility before enabling it; do not enable blindly.
- [ ] Enable DNSSEC after activation using Cloudflare's DS values and registrar support; verify validation.
- [ ] Review registrar lock and account MFA.
- [ ] Separately decide whether domain email is needed. Retain the existing Gmail business contact for now; no paid mailbox subscription is approved. If email is configured later, use that provider's MX, SPF, DKIM and DMARC requirements.

## 11. Verification commands for Windows PowerShell

```powershell
Resolve-DnsName szprimesolutions.co.za -Type NS -Server 1.1.1.1
Resolve-DnsName szprimesolutions.co.za -Type A -Server 1.1.1.1
Resolve-DnsName www.szprimesolutions.co.za -Type CNAME -Server 1.1.1.1
curl.exe -I https://szprimesolutions.co.za
curl.exe -I https://www.szprimesolutions.co.za
```

Expected: the NS query returns the assigned Cloudflare nameservers; the apex resolves to Netlify's destination through flattening; www resolves to the configured Netlify hostname; HTTPS works after verification and publication. The PowerShell commands themselves have not been run; the review used Google DNS-over-HTTPS queries and Python HTTPS HEAD requests as described above.

## 12. References and limitations

- Cloudflare dashboard: https://dash.cloudflare.com/
- Domains.co.za: https://domains.co.za/
- Netlify project: https://app.netlify.com/projects/sz-prime-solutions/overview
- Netlify external DNS documentation reviewed: https://docs.netlify.com/manage/domains/configure-domains/configure-external-dns/
- Cloudflare apex flattening: https://developers.cloudflare.com/dns/cname-flattening/
- Cloudflare Registrar documentation index supplied in chat: https://developers.cloudflare.com/registrar/llms.txt

The original record is based on supplied conversation evidence; subsequent bounded read-only observations are explicitly separated above. It is not a full live audit. Personal address, phone number, internal account/zone identifiers and transaction identifiers are deliberately omitted from this handover. The next action is to reconcile the Netlify project/domain mismatch, then verify the selected deployment, DNS, HTTPS, redirects and access controls before public cutover. Do not repeatedly change nameservers or enable Cloudflare proxying to hide an unresolved hosting problem. Live billing stays disabled; policies, provider agreements and callback migration remain separate release gates.
