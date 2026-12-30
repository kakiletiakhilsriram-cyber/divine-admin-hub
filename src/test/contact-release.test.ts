import { describe, expect, it } from 'vitest';
import { processNotifications } from '../../automation/n8n/faq-router.cjs';
import { ADMIN_EMAIL, gmailMessage, validateEnquiry } from '../../supabase/functions/_shared/contact';
import { resolveAutomationVisitorEmail, validateAutomationEvent } from '../../supabase/functions/_shared/contact-automation';
import { CONTACT_DEV_ORIGIN, contactAllowedOrigins } from '../../supabase/functions/_shared/contact-origins';

const reference = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const base = { request_id: reference, name: 'Visitor', email: 'visitor@example.com', phone: null,
  subject: 'Question', message: 'What are the temple visiting hours?' };

describe('contact release regressions', () => {
  it('keeps configured origins and allows only the exact approved dev hostname', () => {
    const origins = contactAllowedOrigins('https://sree-sitaramalayam.vercel.app, https://preview.example.com');
    expect(origins).toContain('https://sree-sitaramalayam.vercel.app');
    expect(origins).toContain('https://preview.example.com');
    expect(origins).toContain(CONTACT_DEV_ORIGIN);
    for (const origin of ['', 'null', CONTACT_DEV_ORIGIN + '.evil.example', CONTACT_DEV_ORIGIN + '/contact',
      CONTACT_DEV_ORIGIN.replace('https:', 'http:'), 'https://unapproved.vercel.app']) expect(origins).not.toContain(origin);
    expect(() => contactAllowedOrigins('')).toThrow();
  });

  it.each([
    { label: 'ordinary FAQ', email: base.email, name: base.name, route: 'faq' },
    { label: 'temple reply address', email: ADMIN_EMAIL, name: base.name, route: 'admin' },
    { label: 'legacy multiline name', email: base.email, name: 'Legacy\nvisitor', route: 'admin' },
    { label: 'legacy invalid email', email: 'legacy,address@example.com', name: base.name, route: 'admin' },
  ])('notification → router → claim supports $label', async ({ email, name, route }) => {
    // Legacy rows bypass current input validation intentionally; the delivery worker does too.
    const enquiry = { ...base, email, name };
    const mime = atob(gmailMessage(enquiry).replace(/-/g, '+').replace(/_/g, '/'));
    const body = mime.split('\r\n\r\n')[1];
    const text = new TextDecoder().decode(Uint8Array.from(atob(body.replace(/\r\n/g, '')), c => c.charCodeAt(0)));
    const [routed] = processNotifications([{ id: 'local-test', subject: `[Temple enquiry] ${reference}`,
      date: '2026-10-16T00:00:00Z', from: { value: [{ address: ADMIN_EMAIL }] },
      to: { value: [{ address: ADMIN_EMAIL }] }, replyTo: { value: [{ address: email }] }, text,
    }], { deliveryMode: 'live', startAfter: '2026-10-15T00:00:00Z' });
    expect(routed.route).toBe(route);
    expect(routed.deliveryEnabled).toBe(true);
    const event = validateAutomationEvent({ action: 'begin', reference, attemptId: reference,
      route: routed.route, visitorEmail: routed.visitorEmail });
    if (event.action !== 'begin') throw new Error('Expected begin');
    expect(await resolveAutomationVisitorEmail(event, async () => email)).toBe(email);
    if (route === 'admin') expect(routed.visitorEmail).toBe('');
  });

  it('rejects malformed new metadata while allowing a temple-address enquiry for admin review', () => {
    expect(() => validateEnquiry({ ...base, name: 'New\nvisitor' })).toThrow();
    expect(() => validateEnquiry({ ...base, email: 'legacy,address@example.com' })).toThrow();
    expect(validateEnquiry({ ...base, email: ADMIN_EMAIL }).email).toBe(ADMIN_EMAIL);
  });
});
