import { isContactEmail } from './contact-validation.ts';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function validateAutomationEvent(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid event');
  const v = value as Record<string, unknown>;
  if (typeof v.reference !== 'string' || !uuid.test(v.reference) ||
      typeof v.attemptId !== 'string' || !uuid.test(v.attemptId)) throw new Error('Invalid reference');
  if (v.action === 'begin') {
    // The router deliberately withholds an untrusted address on the admin-only path.
    if ((v.route !== 'faq' && v.route !== 'admin') || typeof v.visitorEmail !== 'string' ||
        !(isContactEmail(v.visitorEmail) || (v.route === 'admin' && v.visitorEmail === ''))) throw new Error('Invalid route');
    return { action: 'begin' as const, reference: v.reference, attemptId: v.attemptId,
      route: v.route, visitorEmail: v.visitorEmail.toLowerCase() };
  }
  if (v.action !== 'finish' || !['sent', 'failed', 'uncertain'].includes(String(v.outcome))) throw new Error('Invalid result');
  if (v.providerMessageId != null && (typeof v.providerMessageId !== 'string' || !/^[a-zA-Z0-9_-]{1,200}$/.test(v.providerMessageId))) throw new Error('Invalid provider reference');
  if (v.outcome === 'sent' && !v.providerMessageId) throw new Error('Missing provider reference');
  return { action: 'finish' as const, reference: v.reference, attemptId: v.attemptId,
    outcome: v.outcome as 'sent' | 'failed' | 'uncertain', providerMessageId: v.providerMessageId as string | undefined };
}

export async function resolveAutomationVisitorEmail(
  event: Extract<ReturnType<typeof validateAutomationEvent>, { action: 'begin' }>,
  loadStoredEmail: (reference: string) => Promise<string | null>,
): Promise<string> {
  if (event.visitorEmail) return event.visitorEmail;
  if (event.route !== 'admin') throw new Error('Invalid route');
  const storedEmail = await loadStoredEmail(event.reference);
  if (!storedEmail) throw new Error('Enquiry unavailable');
  // Used only to match the existing row in the claim RPC, never as a mail recipient.
  // Preserve legacy values so an invalid old address can still receive admin review.
  return storedEmail;
}

export async function validAutomationSecret(supplied: string, expected: string): Promise<boolean> {
  if (expected.length < 32 || !supplied) return false;
  const hash = async (value: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
  const [a, b] = await Promise.all([hash(supplied), hash(expected)]);
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}
