const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

const ROUTES = {
  "": { method: "POST", upstreamPath: "/v1/ocr" },
  "searchable-pdf": { method: "POST", upstreamPath: "/v1/ocr/searchable-pdf" },
  "languages": { method: "GET", upstreamPath: "/v1/languages" },
};

function jsonError(status, error) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

export async function onRequest(context) {
  const { request, env, params } = context;
  const pathParts = Array.isArray(params.path)
    ? params.path
    : params.path
      ? [params.path]
      : [];
  const routeKey = pathParts.join("/");
  const route = ROUTES[routeKey];

  if (!route) return jsonError(404, "OCR endpoint not found");

  if (request.method !== route.method) {
    return new Response(null, {
      status: 405,
      headers: { allow: route.method, "cache-control": "no-store" },
    });
  }

  if (!env.OCR_SERVICE_URL || !env.OCR_API_TOKEN) {
    return jsonError(503, "OCR service is not configured");
  }

  let serviceUrl;
  try {
    serviceUrl = new URL(env.OCR_SERVICE_URL);
  } catch {
    return jsonError(503, "OCR service URL is invalid");
  }

  if (
    serviceUrl.protocol !== "https:" &&
    !["localhost", "127.0.0.1"].includes(serviceUrl.hostname)
  ) {
    return jsonError(503, "OCR service URL must use HTTPS");
  }

  const incomingUrl = new URL(request.url);
  const targetUrl = new URL(route.upstreamPath, serviceUrl.href.endsWith("/")
    ? serviceUrl
    : new URL(serviceUrl.href + "/"));

  if (route.method === "POST") {
    const contentType = request.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("multipart/form-data")) {
      return jsonError(415, "Expected a multipart PDF upload");
    }

    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > MAX_UPLOAD_BYTES) {
      return jsonError(413, "PDF exceeds the 20 MiB upload limit");
    }

    const language = incomingUrl.searchParams.get("language") || "ara";
    if (!["ara", "eng"].includes(language)) {
      return jsonError(400, "Unsupported OCR language");
    }
    targetUrl.searchParams.set("language", language);
  }

  const headers = new Headers({
    authorization: `Bearer ${env.OCR_API_TOKEN}`,
    accept: request.headers.get("accept") || "*/*",
  });

  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);

  let upstream;
  try {
    upstream = await fetch(targetUrl, {
      method: route.method,
      headers,
      body: route.method === "POST" ? request.body : undefined,
      redirect: "manual",
    });
  } catch {
    return jsonError(502, "Could not reach the OCR service");
  }

  const responseHeaders = new Headers();
  for (const name of ["content-type", "content-disposition"]) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  responseHeaders.set("cache-control", "no-store");
  responseHeaders.set("x-content-type-options", "nosniff");

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}
