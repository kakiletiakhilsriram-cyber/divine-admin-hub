// Owner-approved stable dev site. Never allow all Vercel previews or suffix matches.
export const CONTACT_DEV_ORIGIN = 'https://divine-admin-hub-git-dev-2-kakiletiakhilsriram-cybers-projects.vercel.app';

export function contactAllowedOrigins(configured: string): string[] {
  if (!configured.trim()) throw new Error('Missing contact origin configuration');
  return [...new Set([...configured.split(',').map((origin) => origin.trim()).filter(Boolean), CONTACT_DEV_ORIGIN])];
}
