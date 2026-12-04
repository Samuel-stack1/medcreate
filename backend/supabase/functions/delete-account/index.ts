import { boundedJson, PayloadTooLarge } from '../request-body.ts';
const siteOrigin = "https://app.sejamedcreate.com.br";
const allowedOrigins = new Set([siteOrigin, "https://studio-med-stickers.studiomed1231.chatgpt.site"]);

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  const headers = {
    "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : siteOrigin,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  };
  const reply = (status: number, code: string) => Response.json({ code }, { status, headers });

  if (origin && !allowedOrigins.has(origin)) return reply(403, "origin_not_allowed");
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return reply(405, "method_not_allowed");

  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return reply(401, "session_required");

  const url = Deno.env.get("SUPABASE_URL");
  const publicKey = Deno.env.get("SUPABASE_ANON_KEY");
  const adminKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !publicKey || !adminKey) return reply(503, "temporarily_unavailable");

  const authVersion = { "X-Supabase-Api-Version": "2024-01-01" };
  try {
    const current = await fetch(url + "/auth/v1/user", { headers: { ...authVersion, apikey: publicKey, authorization } });
    if (!current.ok) {
      const error = await current.json().catch(() => null);
      if ((error?.error_code ?? error?.code) === "user_not_found") return reply(401, "account_missing");
      return current.status >= 500 ? reply(503, "temporarily_unavailable") : reply(401, "session_required");
    }
    const user = await current.json();
    if (!user.id || !user.email || user.is_anonymous) return reply(403, "session_required");

    let input;
    try { input = await boundedJson(request, 4096); }
    catch (error) { return reply(error instanceof PayloadTooLarge ? 413 : 400, error instanceof PayloadTooLarge ? 'payload_too_large' : 'confirmation_required'); }
    if (input?.confirm !== true || typeof input.password !== "string" || !input.password || input.password.length > 128) {
      return reply(400, "confirmation_required");
    }

    const checked = await fetch(url + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { ...authVersion, apikey: publicKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email: user.email, password: input.password, gotrue_meta_security: { captcha_token: typeof input.captchaToken === 'string' ? input.captchaToken.slice(0,2048) : '' } }),
    });
    if (checked.status === 429) return reply(429, "try_later");
    if (!checked.ok) {
      const error = await checked.json().catch(() => null);
      return (error?.error_code ?? error?.code) === "invalid_credentials" ? reply(403, "incorrect_password") : reply(503, "temporarily_unavailable");
    }
    const verified = await checked.json();
    if (verified.user?.id !== user.id) return reply(403, "session_required");

    // Storage objects must be removed through the Storage API before Auth deletion.
    // Every prefix starts with the freshly authenticated user's own ID.
    const storageHeaders = { apikey: adminKey, authorization: "Bearer " + adminKey, "Content-Type": "application/json" };
    const folders = [user.id + "/"];
    const objects = [];
    for (let folderIndex = 0; folderIndex < folders.length; folderIndex++) {
      if (folders.length > 10000) return reply(503, "temporarily_unavailable");
      const prefix = folders[folderIndex];
      for (let offset = 0; ; offset += 100) {
        const listed = await fetch(url + "/storage/v1/object/list/story-photos", {
          method: "POST", headers: storageHeaders,
          body: JSON.stringify({ prefix, limit: 100, offset, sortBy: { column: "name", order: "asc" } }),
        });
        if (!listed.ok) return reply(503, "temporarily_unavailable");
        const entries = await listed.json();
        if (!Array.isArray(entries)) return reply(503, "temporarily_unavailable");
        for (const entry of entries) {
          if (typeof entry.name !== "string" || entry.name.includes("/") || entry.name === "..") return reply(503, "temporarily_unavailable");
          const path = prefix.replace(/\/$/, "") + "/" + entry.name;
          if (!path.startsWith(user.id + "/")) return reply(503, "temporarily_unavailable");
          if (entry.id) objects.push(path); else folders.push(path + "/");
          if (objects.length > 100000) return reply(503, "temporarily_unavailable");
        }
        if (entries.length < 100) break;
      }
    }
    for (let start = 0; start < objects.length; start += 100) {
      const removed = await fetch(url + "/storage/v1/object/story-photos", {
        method: "DELETE", headers: storageHeaders,
        body: JSON.stringify({ prefixes: objects.slice(start, start + 100) }),
      });
      if (!removed.ok) return reply(503, "temporarily_unavailable");
    }

    // Derive the target from Auth. Request data can never select a user.
    const deleted = await fetch(url + "/auth/v1/admin/users/" + encodeURIComponent(user.id), {
      method: "DELETE",
      headers: { ...authVersion, apikey: adminKey, authorization: "Bearer " + adminKey, "Content-Type": "application/json" },
      body: JSON.stringify({ should_soft_delete: false }),
    });
    if (deleted.ok) return reply(200, "deleted");
    const error = await deleted.json().catch(() => null);
    if ((error?.error_code ?? error?.code) === "user_not_found") return reply(200, "deleted");
    return reply(503, "temporarily_unavailable");
  } catch {
    return reply(503, "temporarily_unavailable");
  }
});
