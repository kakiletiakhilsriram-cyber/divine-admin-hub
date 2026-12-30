# Temple enquiry automation runbook

## Current installation

The configured responder is **Temple Enquiry Responses - tracked rollout** (local workflow `h8UkoubeBu4QbTQa`). During rollout, the owner confirmed one approved FAQ response, one admin-review notification, and the corresponding dashboard history. Replays of those references were stopped by the database claim. These are completed historical checks, not a statement about the current host or scheduler's uptime.

The original **Temple Enquiry Responses** workflow must remain unpublished. Do not import or enable a second responder. The tracked JSON export in this repository is a credential-free, disabled template; it is not a live configuration backup. Publishing or changing a Git branch does not update n8n. Normal operation requires the self-hosted Windows host to be awake, online, and running n8n.

## Message flow

1. The website backend stores the enquiry and notification outbox transactionally, then attempts Gmail delivery to the temple inbox.
2. The Gmail trigger polls for original `[Temple enquiry]` notifications. The approved FAQ matcher uses only the owner's supplied answers; an unmatched question goes to admin review.
3. Before either outgoing email, the HTTP node claims the enquiry in the database through `contact-automation-event` with its private Header Auth credential. A repeated/concurrent claim returns `allowed:false`, preventing a second send.
4. Gmail sends an approved answer to the validated visitor address, or a review notification to the temple. A result callback records provider acceptance or uncertain delivery in the timeline. Acceptance does not prove inbox delivery.
5. Subsequent visitor replies go to the temple for personal handling. The admin marks Replied/Closed explicitly; Gmail conversations are not automatically synchronized back to the website.

The stable dev release fixes do not require editing the running workflow. The updated tracking endpoint supports the existing router's admin-only fallback with an empty visitor address by resolving the stored row. It does not relax FAQ recipient checks.

## Credentials and deployment

Use the existing Gmail credential and the dedicated `Authorization: Bearer ...` Header Auth credential selected on all five HTTP nodes. Never paste secrets into workflow code, JSON, Git, chat, screenshots or logs. See [backend and initial provisioning](../../docs/contact-enquiry-tracking.md). Its migration was applied during rollout; do not apply it again or run both migration copies.

For a genuinely new installation, import `temple-faq-tracked-workflow.json` unpublished, select credentials, and perform a controlled test with an owner-approved recipient and fresh `startAfter` timestamp. After approval, enable both send nodes, set delivery mode to live, publish the replacement and leave the old responder unpublished. The exports remain off in Git intentionally. No automatic replies should be reconstructed for old enquiries.

## Monitoring and recovery

- Check that the intended workflow is published and Gmail checks are occurring. Check execution errors without sharing message bodies or credentials.
- The website's initial notification retry worker is separate from n8n. This installation selected cron-job.org at a one-minute interval. Verify that existing job's enabled state and execution history before claiming retries are healthy. Do not add a second Vault/pg_cron schedule.
- Gmail Send is not automatically retried: a timeout may occur after Gmail accepted the email. Inspect Gmail Sent for the reference before any manual resend. Never clear durable claims to retry blindly.
- Only idempotent finish callbacks retry automatically (up to three times). If acceptance occurred but tracking failed, inspect the failed execution and retry only the result callback once the cause is fixed. Do not re-run the Gmail send node.
- A processing claim older than ten minutes appears uncertain/Needs attention in the dashboard. Review it; it is not automatically reclaimed for another send.
- A failed begin callback sends nothing from the responder. The original enquiry and initial notification are still available. Investigate the backend/authentication error before retrying the failed callback.
- The approved `startAfter` timestamp and existing claims protect historical enquiries. Do not reset either as a troubleshooting shortcut.

## Changing approved FAQs

Obtain owner-approved facts first. Edit `approved-faq.json` and the corresponding answers/patterns in `faq-router.cjs`; test intended wording and ambiguous questions with `npm run test:faq`. Regenerate exports with `node automation/n8n/build-workflow.cjs` followed by `node automation/n8n/build-tracked-workflow.cjs` and review them. Update the existing running workflow deliberately through a staged test; do not enable an additional imported copy. The old untracked export is retained only as the generator's input, not as the recommended production responder.

See [dev release deployment and acceptance](../../docs/dev-release-fixes.md) for the current release gate. No production merge, final database cutover or authenticator enrolment is implied by this document.
