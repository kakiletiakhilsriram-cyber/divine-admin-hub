# Dev release fixes and deployment checklist

Scope: dev-2 only. Do not merge main, promote production, run final contact cutover, enable MFA enrolment, rotate credentials or reapply migrations as part of these fixes.

## Changes

- `submit-contact` preserves configured origins and explicitly includes the single owner-approved stable dev-2 origin. Unknown/similar hostnames remain blocked. Missing base configuration still fails closed.
- Single-line metadata rejects control characters. The form and backend share address validation; message bodies retain multiline/Telugu support.
- `contact-automation-event` handles withheld addresses on the admin-review route by looking up the stored enquiry. The existing claim RPC still validates the row and prevents duplicate claims. FAQ validation remains strict. No SQL migration or running n8n graph change is needed.
- MCP build integration, generated manifest, tool definitions and unused OAuth consent page are removed. A minimal `mcp` retirement function returns 410 without reading a token or accessing the database. It is only needed if an old endpoint is deployed; source removal alone does not remove an already deployed function.
- Local verification uses npm/package-lock.json: `npm ci` and `npm run build`. The redundant text `bun.lock` was removed with the MCP dependency. Lovable's existing binary `bun.lockb` and its subsequent host-generated update are preserved; do not overwrite those concurrent host changes during deployment.

Lovable subsequently applied `0005_restrict_public_message_inserts` and committed its tests on dev-2. This restricts the legacy insert policy without removing it, so the production form remains compatible before final cutover. The owner-triggered change is preserved; do not reapply or undo it while deploying these functions. The expanded isolated contact database suite passes 41 checks.

## Backend deployment (shared by dev and production)

Deploy the two contact functions from the reviewed dev-2 commit, including their `_shared` imports:

1. `submit-contact` (includes `contact.ts`, `contact-validation.ts`, `contact-origins.ts` and existing runtime).
2. `contact-automation-event` (includes `contact-automation.ts` and `contact-validation.ts`).

The live function inventory currently lists only the three contact functions; a read-only request to `/functions/v1/mcp` returned 404. Do not create a new MCP deployment in this state. If another environment still has the old function, deploy the retirement endpoint over it while preserving gateway JWT protection. An authenticated request reaching that replacement returns 410.

No new secrets, changed database permissions or migrations are required. Do not expose current secrets to deploy. The configured origins are preserved, and the new dev origin is versioned in the function code. Vercel frontend deployment does not deploy these functions.

Also inspect the existing external-app/OAuth server setting and turn it off if still enabled. Do not disable the temple's ordinary email/password sign-in or the separate Google OAuth credentials used for Gmail. Record any unavailable control for the backend owner rather than guessing a dashboard path.

## Acceptance

- Stable dev origin OPTIONS to submit-contact: 204 and exact matching allow-origin; production also accepted; unrelated origin 403. These checks send no email.
- Invalid form input: rejected before enqueueing. Worker and automation unauthenticated requests rejected; these checks must not invoke an authorized worker.
- One controlled FAQ enquiry and one unmatched enquiry from an owner-approved recipient: initial notification, correct reply/review destination, expected history. A replay must stop at the durable claim. Do not replay old enquiries to test sending.
- An admin-review claim with a withheld email resolves an existing row; missing reference fails; FAQ with an empty address is rejected. Exercise malformed legacy cases offline to avoid introducing bad live data.
- Existing tracked n8n workflow remains the only active responder. Check the current retry job separately. Do not publish an export just because it is in Git.
- Dev Vercel deployment is Ready at the intended SHA; login and recovery still work; `VITE_ADMIN_MFA_ENABLED` remains unset/false. No authenticator enrolment.

## Production later

Approve the final SHA only after dev acceptance. Merge/main auto-deployment is a separate production action. After production contact delivery is confirmed, approve the manual anonymous-insert cutover separately. An old-frontend-only rollback is not valid after that policy is removed.
