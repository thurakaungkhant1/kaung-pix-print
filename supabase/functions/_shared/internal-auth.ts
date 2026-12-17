// Authenticates calls made by this project's own database triggers.
// The trigger sends a server-only token (public.internal_tokens, unreadable by app users).
import { createClient } from 'npm:@supabase/supabase-js@2';

export async function requireInternalCaller(req: Request): Promise<Response | null> {
  const deny = () =>
    new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401, headers: { 'Content-Type': 'application/json' },
    });
  const provided = req.headers.get('x-internal-token') ?? '';
  if (provided.length < 32) return deny();
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data } = await admin.from('internal_tokens').select('token').eq('name', 'notify').maybeSingle();
  return data?.token && data.token === provided ? null : deny();
}
