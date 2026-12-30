import { describe, expect, it, vi } from 'vitest';
import { resolveAutomationVisitorEmail, validateAutomationEvent } from '../../supabase/functions/_shared/contact-automation';
const reference = 'a507a3c5-056b-48ee-8c38-67fefe8ba320';
const begin = { action: 'begin', reference, attemptId: reference, route: 'admin', visitorEmail: 'visitor@example.com' };
describe('automation callback validation', () => {
  it('accepts a begin claim and a provider-confirmed completion', () => {
    expect(validateAutomationEvent(begin).action).toBe('begin');
    expect(validateAutomationEvent({action:'finish',reference,attemptId:reference,outcome:'sent',providerMessageId:'abc123'}).action).toBe('finish');
  });
  it.each([null, [], {...begin,reference:'bad'}, {...begin,route:'send-any-email'}, {...begin,visitorEmail:'x\r\nBcc: other@example.com'},
    {action:'finish',reference,attemptId:reference,outcome:'sent'}, {action:'finish',reference,attemptId:reference,outcome:'delivered'},
    {action:'finish',reference,attemptId:reference,outcome:'sent',providerMessageId:'a\nb'}])('rejects invalid/unverifiable events: %j', value => {
    expect(()=>validateAutomationEvent(value)).toThrow();
  });
  it('accepts uncertainty without inventing a provider message id',()=>{
    expect(validateAutomationEvent({action:'finish',reference,attemptId:reference,outcome:'uncertain'})).toMatchObject({outcome:'uncertain'});
  });

  it('resolves withheld admin-review addresses from the stored enquiry only', async () => {
    const event = validateAutomationEvent({ ...begin, visitorEmail: '' });
    if (event.action !== 'begin') throw new Error('Expected begin');
    const lookup = vi.fn().mockResolvedValue('stored@example.com');
    await expect(resolveAutomationVisitorEmail(event, lookup)).resolves.toBe('stored@example.com');
    expect(lookup).toHaveBeenCalledWith(reference);
  });

  it('keeps legacy invalid addresses usable for row matching, never for visitor delivery', async () => {
    const event = validateAutomationEvent({ ...begin, visitorEmail: '' });
    if (event.action !== 'begin') throw new Error('Expected begin');
    await expect(resolveAutomationVisitorEmail(event, async () => 'legacy,address@example.com')).resolves.toBe('legacy,address@example.com');
    expect(() => validateAutomationEvent({ ...begin, route: 'faq', visitorEmail: '' })).toThrow();
    expect(() => validateAutomationEvent({ ...begin, route: 'faq', visitorEmail: 'legacy,address@example.com' })).toThrow();
  });

  it('fails closed for a missing enquiry or a failed lookup', async () => {
    const event = validateAutomationEvent({ ...begin, visitorEmail: '' });
    if (event.action !== 'begin') throw new Error('Expected begin');
    await expect(resolveAutomationVisitorEmail(event, async () => null)).rejects.toThrow('Enquiry unavailable');
    await expect(resolveAutomationVisitorEmail(event, async () => { throw new Error('Database unavailable'); })).rejects.toThrow();
  });

  it('preserves supplied addresses for the existing database mismatch check', async () => {
    const event = validateAutomationEvent(begin);
    if (event.action !== 'begin') throw new Error('Expected begin');
    const lookup = vi.fn();
    await expect(resolveAutomationVisitorEmail(event, lookup)).resolves.toBe(begin.visitorEmail);
    expect(lookup).not.toHaveBeenCalled();
  });
});
