# Enhanced login development testing

## Deployment boundaries

- Development frontend: Vercel Preview builds from `dev-2`.
- Production frontend: `main`; production promotion is a separate step after testing.
- The development and production frontends currently use the same Lovable-backed Supabase project. This is not an isolated staging database or Auth service.
- Keep `VITE_ADMIN_MFA_ENABLED` unset or `false` during this phase. Already-enrolled accounts still require MFA; this flag controls new enrolment only.
- The owner reports migration `0004_admin_mfa_assurance` is already applied. The integration retains the existing `dev-2` migration, snapshot and journal unchanged. Do not rerun the alternative Supabase copy.
- Do not change n8n, submit real contact enquiries, create users, or edit live temple content as incidental login testing.

## Development acceptance checks

1. Confirm the Vercel Preview deployment is Ready and identifies the merged `dev-2` commit. Check the exact preview hostname before signing in.
2. While signed out, opening `/#/admin` or `/#/admin/security` must lead to the login page without displaying private content.
3. Check login on desktop and a narrow mobile screen: labels, readable validation, password visibility, keyboard focus, and no horizontal scrolling.
4. The admin privately signs in with their current password. Verify all dashboard modules load without editing data. Account security must show enrolment as unavailable while the build flag is off.
5. Sign out and verify private routes close. Test trusted-device persistence only on a personally controlled device; closing a tab alone does not revoke a session.
6. The owner already confirmed recovery on the feature-branch preview. Before testing recovery from the new `dev-2` hostname, add that exact origin plus `/?auth_callback=recovery` to the backend's allowed redirect URLs. Do not assume another preview's redirect entry covers it. Open the recovery email in the browser profile that requested it; do not share the link.
7. Record any failures before approving production promotion. Automated tests use mocks or an ephemeral database; they do not prove live Auth settings or email delivery.

## Authenticator rollout

Do not enrol the only real administrator against the shared backend while production still uses an older login frontend. For isolated end-to-end MFA tests, provision a separate backend and test administrator with separate Preview environment variables and redirect URLs. Otherwise first verify and publish an MFA-compatible production frontend with enrolment disabled, confirm TOTP support and an owner-assisted lost-factor recovery procedure, then enable enrolment deliberately. No SMS provider or paid authenticator subscription is required by this implementation.

See [the login guide](admin-login-enhancements.md) for backend enforcement, private enrolment, recovery and rollback procedures.
