// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { allowedBackendPath, proxyBackend } from "@/lib/backend-proxy";
import { authErrorKind, backendBrowserUrl } from "@/lib/backend-transport";
import { articleCoverUrl, fetchArticleCover, safeCoverSource } from "@/lib/article-media";
import { INDEPENDENT_BACKEND, usesIndependentBackend } from "@/lib/backend-settings";
import { coverDimensions } from "@/lib/article-upload";

const origin = "https://backend.example";
const config = { origin, key: "sb_publishable_test" };

describe("same-origin backend requests", () => {
  it("selects the independent backend only on sungroup.biz and www", () => {
    expect(usesIndependentBackend("sungroup.biz")).toBe(true);
    expect(usesIndependentBackend("www.sungroup.biz")).toBe(true);
    expect(usesIndependentBackend("localhost")).toBe(false);
    expect(usesIndependentBackend("sungroup.biz.evil.example")).toBe(false);
    expect(INDEPENDENT_BACKEND.origin).toBe("https://fqgohrfbqqjtbkublkss.supabase.co");
  });
  it.each(["/auth/v1/token?grant_type=password", "/rest/v1/articles?select=title", "/rest/v1/rpc/submit_inquiry", "/storage/v1/object/sign/inquiry-files/test.pdf?token=test"])("routes %s through sungroup.biz", (path) => {
    expect(backendBrowserUrl(`${origin}${path}`, origin, "https://sungroup.biz")).toBe(`https://sungroup.biz/backend${path}`);
  });
  it("does not intercept unrelated hosts or an already proxied URL", () => {
    expect(backendBrowserUrl("https://other.example/rest/v1/articles", origin, "https://sungroup.biz")).toBe("https://other.example/rest/v1/articles");
    expect(backendBrowserUrl("https://sungroup.biz/backend/auth/v1/user", origin, "https://sungroup.biz")).toBe("https://sungroup.biz/backend/auth/v1/user");
  });
  it("preserves the caller bearer, RPC body, pagination and provider errors without caching", async () => {
    const upstream = vi.fn<typeof fetch>().mockResolvedValue(new Response('{"code":"invalid_credentials"}', { status: 400, headers: { "Content-Type": "application/json", "Content-Range": "0-2/3" } }));
    const response = await proxyBackend(new Request("https://sungroup.biz/backend/rest/v1/rpc/submit_inquiry", { method: "POST", headers: { Authorization: "Bearer caller-token", apikey: "untrusted-key", Cookie: "private-cookie", Origin: "https://sungroup.biz", "Content-Type": "application/json" }, body: '{"goods":"sample"}' }), config, upstream);
    const [url, options] = upstream.mock.calls[0] ?? [];
    expect(url).toBe(`${origin}/rest/v1/rpc/submit_inquiry`);
    const headers = new Headers(options?.headers);
    expect(headers.get("authorization")).toBe("Bearer caller-token");
    expect(headers.get("apikey")).toBe(config.key);
    expect(headers.has("cookie")).toBe(false);
    expect(options?.body).toBeInstanceOf(Uint8Array);
    expect(response.status).toBe(400);
    expect(response.headers.get("content-range")).toBe("0-2/3");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ code: "invalid_credentials" });
  });
  it("strips an opaque publishable key from Authorization", async () => {
    const upstream = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ ok: true }));
    await proxyBackend(new Request("https://sungroup.biz/backend/rest/v1/articles", { headers: { Authorization: `Bearer ${config.key}` } }), config, upstream);
    expect(new Headers(upstream.mock.calls[0]?.[1]?.headers).has("authorization")).toBe(false);
  });
  it.each(["/auth/v1/admin/users", "/rest/v1/../../auth/v1/admin", "/storage/v1/object/%252e%252e/secrets", "//evil.example/storage/v1/object/x", "/functions/v1/admin"])("rejects %s", (path) => expect(allowedBackendPath(path)).toBe(false));
  it("rejects cross-origin writes before contacting the backend", async () => {
    const upstream = vi.fn<typeof fetch>();
    const response = await proxyBackend(new Request("https://sungroup.biz/backend/auth/v1/token", { method: "POST", headers: { Origin: "https://evil.example" }, body: "{}" }), config, upstream);
    expect(response.status).toBe(403);
    expect(upstream).not.toHaveBeenCalled();
  });
  it("never redirects the browser to the upstream hostname", async () => {
    const upstream = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 302, headers: { Location: `${origin}/auth/v1/user` } }));
    const response = await proxyBackend(new Request("https://sungroup.biz/backend/auth/v1/user"), config, upstream);
    expect(response.status).toBe(502);
    expect(response.headers.has("location")).toBe(false);
  });
  it("reports backend connection failure as unavailable, not invalid credentials", async () => {
    const upstream = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("fetch failed"));
    const response = await proxyBackend(new Request("https://sungroup.biz/backend/auth/v1/token", { method: "POST", body: "{}" }), config, upstream);
    expect(response.status).toBe(503);
    expect((await response.json()).code).toBe("backend_unavailable");
    expect(authErrorKind({ status: 503 })).toBe("connection");
    expect(authErrorKind({ code: "invalid_credentials", status: 400 })).toBe("credentials");
    expect(authErrorKind({ name: "AuthRetryableFetchError" })).toBe("connection");
  });
});

describe("published news covers", () => {
  it("shrinks large uploads proportionally and never enlarges small photos", () => {
    expect(coverDimensions(3200, 2400)).toEqual({ width: 1600, height: 1200 });
    expect(coverDimensions(600, 400)).toEqual({ width: 600, height: 400 });
  });
  it("generates versioned same-origin image URLs", () => {
    expect(articleCoverUrl("canton-fair-buyer-tips-en", "2026-12-05", 600)).toBe("/media/articles/canton-fair-buyer-tips-en?v=2026-12-05&width=600");
  });
  it("allows only signed article covers on explicitly trusted hosts", () => {
    expect(safeCoverSource(`${origin}/storage/v1/object/sign/article-covers/a.jpg?token=test`, origin)?.hostname).toBe("backend.example");
    expect(safeCoverSource("https://evil.example/storage/v1/object/sign/article-covers/a.jpg?token=test", origin)).toBeNull();
    expect(safeCoverSource(`${origin}/storage/v1/object/sign/inquiry-files/private.pdf?token=test`, origin)).toBeNull();
    expect(safeCoverSource(`${origin}/storage/v1/object/sign/article-covers/a.jpg`, origin)).toBeNull();
  });
  it("requests width 600 and quality 75 for news cards", async () => {
    const upstream = vi.fn<typeof fetch>().mockResolvedValue(new Response("image", { headers: { "Content-Type": "image/webp" } }));
    await fetchArticleCover(new URL(`${origin}/storage/v1/object/sign/article-covers/a.jpg?token=test`), 600, upstream);
    const call = upstream.mock.calls[0]?.[0];
    if (!(call instanceof URL)) throw new Error("Expected transformed URL");
    expect(call.pathname).toBe("/storage/v1/render/image/sign/article-covers/a.jpg");
    expect(call.searchParams.get("width")).toBe("600");
    expect(call.searchParams.get("quality")).toBe("75");
    expect(call.searchParams.get("token")).toBe("test");
  });
  it("falls back to the original when storage transformations are unavailable", async () => {
    const upstream = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response("Not enabled", { status: 400 })).mockResolvedValueOnce(new Response("image", { headers: { "Content-Type": "image/jpeg" } }));
    const source = new URL(`${origin}/storage/v1/object/sign/article-covers/a.jpg?token=test`);
    const result = await fetchArticleCover(source, 1200, upstream);
    expect(result.ok).toBe(true);
    expect(upstream.mock.calls[1]?.[0]).toEqual(source);
  });
});