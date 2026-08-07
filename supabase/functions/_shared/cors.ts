/**
 * Strict CORS allowlist shared by all edge functions.
 *
 * No wildcards: only the production domains and this project's own
 * Lovable preview/sandbox hosts are reflected back. Any other origin gets the
 * canonical production domain, which makes the browser block the response.
 */

const PROJECT_ID = '90cec408-1cf0-4164-a501-a9b53c2a1a98';

export const DEFAULT_ORIGIN = 'https://implantx.cl';

const EXACT_ORIGINS = new Set([
  'https://implantx.cl',
  'https://www.implantx.cl',
  'https://app.implantx.cl',
  'https://implantx.lovable.app',
  'https://predict-care-report.lovable.app',
]);

// Only this project's own preview hosts (project id embedded), never *.lovable.app
const PROJECT_HOST_PATTERNS = [
  new RegExp(`^https://([a-z0-9-]+--)?${PROJECT_ID}\\.lovable\\.app$`),
  new RegExp(`^https://([a-z0-9-]+--)?${PROJECT_ID}\\.lovableproject\\.com$`),
  new RegExp(`^https://${PROJECT_ID}\\.sandbox\\.lovable\\.dev$`),
];

export function isOriginAllowed(origin: string | null): boolean {
  if (!origin) return false;
  if (EXACT_ORIGINS.has(origin)) return true;
  return PROJECT_HOST_PATTERNS.some((p) => p.test(origin));
}

export function getAllowedOrigin(origin: string | null): string {
  return isOriginAllowed(origin) ? (origin as string) : DEFAULT_ORIGIN;
}

export function getCorsHeaders(reqOrOrigin: Request | string | null): Record<string, string> {
  const origin =
    typeof reqOrOrigin === 'string' || reqOrOrigin === null
      ? reqOrOrigin
      : reqOrOrigin.headers.get('origin');

  return {
    'Access-Control-Allow-Origin': getAllowedOrigin(origin),
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

/**
 * Browser-facing public functions: reject calls from a browser on a
 * non-allowlisted origin. Server-to-server calls (no Origin header) pass.
 */
export function rejectDisallowedOrigin(req: Request): Response | null {
  const origin = req.headers.get('origin');
  if (origin && !isOriginAllowed(origin)) {
    return new Response(JSON.stringify({ success: false, error: 'Origen no permitido' }), {
      status: 403,
      headers: { ...getCorsHeaders(null), 'Content-Type': 'application/json' },
    });
  }
  return null;
}
