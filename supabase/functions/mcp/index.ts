// Retirement endpoint: deploy over the old generated function before removing it.
// No tokens are read, no tools are registered, and no database access is possible.
Deno.serve(() => Response.json({ error: 'External app integration is disabled' }, { status: 410 }));
