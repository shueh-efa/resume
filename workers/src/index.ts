import { handlePostContact } from './handlers/contact';
import { handleGetSiteConfig } from './handlers/siteConfig';
import { handlePostTrack } from './handlers/track';
import type { Env } from './types';
import { buildCorsHeaders, jsonResponse } from './utils';

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const corsHeaders = buildCorsHeaders(request.headers.get('Origin'), env.ALLOWED_ORIGIN);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    try {
      if (url.pathname === '/api/health' && request.method === 'GET') {
        return jsonResponse({ ok: true, service: 'shueh-efa-resume-api' }, 200, corsHeaders);
      }

      if (url.pathname === '/api/site-config' && request.method === 'GET') {
        return handleGetSiteConfig(env, corsHeaders);
      }

      if (url.pathname === '/api/contact' && request.method === 'POST') {
        return await handlePostContact(request, env, ctx, corsHeaders);
      }

      if (url.pathname === '/api/track' && request.method === 'POST') {
        return await handlePostTrack(request, env, corsHeaders);
      }

      return jsonResponse({ ok: false, code: 'NOT_FOUND', message: '找不到對應的 API 端點。' }, 404, corsHeaders);
    } catch {
      return jsonResponse(
        { ok: false, code: 'INTERNAL_ERROR', message: '伺服器暫時忙碌，請稍後再試。' },
        500,
        corsHeaders,
      );
    }
  },
};
