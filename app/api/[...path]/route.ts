// Forward the existing API contracts to Gateway. No database or signing secrets are used here.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function proxy(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (!["auth", "meters", "usage", "alerts", "anomalies"].includes(path[0]) ||
      path.some((segment) => segment === "." || segment === "..")) {
    return Response.json({ detail: "Unknown API route." }, { status: 404 });
  }
  try {
    // Read at request time so a future container can use its Gateway service name.
    const gateway = new URL(process.env.API_GATEWAY_URL || "http://localhost:8080");
    if (!["http:", "https:"].includes(gateway.protocol) || gateway.username || gateway.password ||
        gateway.pathname !== "/" || gateway.search || gateway.hash) {
      throw new Error("Invalid Gateway origin");
    }
    const destination = new URL(`/api/${path.map(encodeURIComponent).join("/")}${new URL(request.url).search}`, gateway);
    const headers = new Headers();
    for (const name of ["authorization", "content-type", "accept"]) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    const upstream = await fetch(destination, {
      method: request.method, headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer(),
      redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(20000),
    });
    const responseHeaders = new Headers({ "Cache-Control": "no-store", Vary: "Authorization" });
    for (const name of ["content-type", "www-authenticate", "x-gridpulse-instance", "allow"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    const body = upstream.status === 204 || upstream.status === 304 ? null : upstream.body;
    return new Response(body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return Response.json({ detail: "API Gateway is unavailable. Please try again shortly." },
      { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export { proxy as GET, proxy as HEAD, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
