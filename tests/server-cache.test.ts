import { describe, expect, it, vi } from "vitest";
import server, { applyHtmlCacheControl, HTML_CACHE_CONTROL } from "@/server";

const mockServerFetch = vi.fn();

vi.mock("@tanstack/react-start/server-entry", () => ({
  default: {
    fetch: (...args: unknown[]) => mockServerFetch(...args),
  },
}));

describe("server.ts HTML caching headers", () => {
  it("sets public edge Cache-Control on GET and HEAD 200 text/html responses via a new Response", async () => {
    for (const method of ["GET", "HEAD"] as const) {
      const upstream = new Response(method === "HEAD" ? null : "<html>ok</html>", {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "x-custom": "keep",
        },
      });
      // Simulate an immutable Headers instance (e.g. Cloudflare/Fetch immutable response)
      vi.spyOn(upstream.headers, "set").mockImplementation(() => {
        throw new TypeError("Headers are immutable");
      });

      const res = applyHtmlCacheControl(new Request("https://example.com/", { method }), upstream);
      expect(res).not.toBe(upstream);
      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toBe(HTML_CACHE_CONTROL);
      expect(res.headers.get("x-custom")).toBe("keep");
      if (method === "GET") {
        expect(await res.text()).toBe("<html>ok</html>");
      }
    }
  });

  it("does not add public HTML cache header to POST, JSON, or redirect responses", () => {
    const postRes = applyHtmlCacheControl(
      new Request("https://example.com/", { method: "POST" }),
      new Response("<html>ok</html>", {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
    );
    expect(postRes.headers.get("cache-control")).toBeNull();

    const jsonRes = applyHtmlCacheControl(
      new Request("https://example.com/api", { method: "GET" }),
      new Response('{"ok":true}', {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    expect(jsonRes.headers.get("cache-control")).toBeNull();

    const redirectRes = applyHtmlCacheControl(
      new Request("https://example.com/old", { method: "GET" }),
      new Response(null, {
        status: 302,
        headers: { location: "/" },
      }),
    );
    expect(redirectRes.headers.get("cache-control")).toBeNull();
  });

  it("sets Cache-Control: no-store on 4xx and 5xx error responses", async () => {
    const notFound = applyHtmlCacheControl(
      new Request("https://example.com/missing", { method: "GET" }),
      new Response("<html>404</html>", {
        status: 404,
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
    );
    expect(notFound.status).toBe(404);
    expect(notFound.headers.get("cache-control")).toBe("no-store");

    // Catastrophic h3-swallowed 500 JSON error normalized to 500 HTML with no-store
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockServerFetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ unhandled: true, message: "HTTPError" }), {
        status: 500,
        headers: { "content-type": "application/json" },
      }),
    );
    const catastrophic = await server.fetch(new Request("https://example.com/"), {}, {});
    expect(catastrophic.status).toBe(500);
    expect(catastrophic.headers.get("cache-control")).toBe("no-store");

    // Thrown error in handler -> 500 error page with no-store
    mockServerFetch.mockRejectedValueOnce(new Error("boom"));
    const thrown = await server.fetch(new Request("https://example.com/"), {}, {});
    expect(thrown.status).toBe(500);
    expect(thrown.headers.get("cache-control")).toBe("no-store");
    consoleSpy.mockRestore();
  });

  it("applies HTML cache headers through server.fetch for normal SSR HTML responses", async () => {
    mockServerFetch.mockResolvedValueOnce(
      new Response("<!doctype html><html><body>ACM</body></html>", {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
    );
    const res = await server.fetch(new Request("https://example.com/events"), {}, {});
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe(
      "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    );
  });
});
