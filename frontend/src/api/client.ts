export const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:5000/api/v1" : "/api/v1");

if (import.meta.env.PROD && !import.meta.env.VITE_API_URL) {
  console.error("VITE_API_URL is not configured for production build; falling back to /api/v1.");
}

interface CachedEntry {
  data: any;
  expiresAt: number;
}

const DEFAULT_CACHE_TTL_MS = 45_000;
const getResponseCache = new Map<string, CachedEntry>();
const inFlightRequests = new Map<string, Promise<any>>();
const cacheInvalidationListeners = new Set<(prefix?: string) => void>();

function getTokenFingerprint(): string {
  const token = localStorage.getItem("hbs-token") || sessionStorage.getItem("hbs-token") || "anon";
  return token.slice(-16);
}

export function onApiCacheInvalidate(listener: (prefix?: string) => void): () => void {
  cacheInvalidationListeners.add(listener);
  return () => cacheInvalidationListeners.delete(listener);
}

export function invalidateApiCache(prefix?: string) {
  if (!prefix) {
    getResponseCache.clear();
  } else {
    for (const key of Array.from(getResponseCache.keys())) {
      if (key.includes(prefix)) {
        getResponseCache.delete(key);
      }
    }
  }
  cacheInvalidationListeners.forEach((fn) => {
    try {
      fn(prefix);
    } catch {}
  });
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem("hbs:sync-pulse", String(Date.now()));
    } catch {}
  }
}

export interface ApiRequestOptions extends RequestInit {
  cacheTtlMs?: number;
  skipCache?: boolean;
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const url = endpoint.startsWith("http") ? endpoint : `${API_BASE}${endpoint}`;
  const method = (options.method || "GET").toUpperCase();
  const isGet = method === "GET";
  const cacheKey = `${getTokenFingerprint()}::${url}`;

  if (isGet && !options.skipCache && options.cache !== "no-store") {
    const cached = getResponseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    const existingFlight = inFlightRequests.get(cacheKey);
    if (existingFlight) {
      return existingFlight as Promise<T>;
    }
  }

  const exec = (async () => {
    const headers = new Headers(options.headers || {});
    if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
    }

    const token = localStorage.getItem("hbs-token") || sessionStorage.getItem("hbs-token");
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const { cacheTtlMs, skipCache, ...fetchOptions } = options;

    const res = await fetch(url, {
      ...fetchOptions,
      headers,
      credentials: "include",
    });

    const isJson = res.headers.get("content-type")?.includes("application/json");
    const data = isJson ? await res.json() : await res.text();

    if (!res.ok) {
      const errorMsg =
        (typeof data === "object" && data?.error?.message) ||
        (typeof data === "object" && data?.message) ||
        `Request failed with status ${res.status}`;
      const err: any = new Error(errorMsg);
      err.status = res.status;
      err.code = typeof data === "object" ? data?.error?.code || data?.code : undefined;
      err.details = typeof data === "object" ? data?.error?.details || data?.details : undefined;
      err.payload = data;
      throw err;
    }

    const result = (typeof data === "object" && "data" in data ? data.data : data) as T;

    if (isGet && !skipCache && options.cache !== "no-store") {
      const ttl = cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
      if (ttl > 0) {
        getResponseCache.set(cacheKey, {
          data: result,
          expiresAt: Date.now() + ttl,
        });
      }
    } else if (!isGet) {
      // Automatically invalidate cached GET views after mutations so dashboards/pages stay fresh
      const modulePrefix = endpoint.split("?")[0].split("/").slice(0, 2).join("/");
      invalidateApiCache(modulePrefix || undefined);
      if (endpoint.includes("/admin/") || endpoint.includes("/roles/") || endpoint.includes("/auth/")) {
        invalidateApiCache();
      }
    }

    return result;
  })();

  if (isGet && !options.skipCache && options.cache !== "no-store") {
    inFlightRequests.set(cacheKey, exec);
    try {
      return await exec;
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  }

  return exec;
}
