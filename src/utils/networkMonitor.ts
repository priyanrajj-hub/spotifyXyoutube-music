export interface NetworkLogEntry {
  id: string;
  domain: string;
  url: string;
  method: string;
  status: number;
  timestamp: number;
}

const logs: NetworkLogEntry[] = [];
const listeners = new Set<() => void>();
let installed = false;

export function installNetworkMonitor(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  const origFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    let domain = 'localhost';
    try {
      domain = new URL(rawUrl, window.location.origin).hostname;
    } catch {
      domain = 'unknown';
    }

    try {
      const resp = await origFetch(input, init);
      logs.unshift({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        domain,
        url: rawUrl,
        method: init?.method || 'GET',
        status: resp.status,
        timestamp: Date.now(),
      });
      if (logs.length > 100) logs.pop();
      listeners.forEach((fn) => fn());
      return resp;
    } catch (err) {
      logs.unshift({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        domain,
        url: rawUrl,
        method: init?.method || 'GET',
        status: 0,
        timestamp: Date.now(),
      });
      if (logs.length > 100) logs.pop();
      listeners.forEach((fn) => fn());
      throw err;
    }
  };
}

export function getNetworkLogs(): NetworkLogEntry[] {
  return [...logs];
}

export function subscribeNetworkLogs(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
