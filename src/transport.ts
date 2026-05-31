import type { ConnectRequest, SignDataRequest, WalletProtocolAction, WalletProtocolResponse } from "./types";

type ResponseCallback = (response: WalletProtocolResponse) => void;

export const WEB_ROUTES: Record<WalletProtocolAction, string> = {
  connect: "connect",
  sign: "sign",
  data: "auth",
  network: "network",
  swap: "swap",
};

export function detectExtension(): boolean {
  return !!(globalThis as typeof globalThis & { window?: { banjo?: { isBanjo?: boolean } } }).window?.banjo?.isBanjo;
}

export function extensionRequest<T>(action: string, payload?: Record<string, unknown>): Promise<T> {
  const banjo = (globalThis as typeof globalThis & { window?: { banjo?: { request?: Function } } }).window?.banjo;
  if (!banjo?.request) throw new Error("Banjo extension not available");

  return banjo.request({ action, ...payload }) as Promise<T>;
}

export function openPopup(url: string, siteName?: string): Window | null {
  const width = 400;
  const height = 700;
  const left = (globalThis.screen?.width ?? 1024) / 2 - width / 2;
  const top = (globalThis.screen?.height ?? 768) / 2 - height / 2;
  const features = `width=${width},height=${height},left=${left},top=${top},popup=1`;
  return globalThis.open(url, siteName ?? "Banjo", features);
}

export function webRequest<T>(
  baseUrl: string,
  action: WalletProtocolAction,
  params: Record<string, string>,
  timeoutMs: number,
): Promise<T> {
  const route = WEB_ROUTES[action];
  const query = new URLSearchParams(params).toString();
  const url = `${baseUrl}/${route}?${query}`;

  return new Promise((resolve, reject) => {
    const popup = openPopup(url, params.name);
    if (!popup) {
      reject(new Error("Popup was blocked by the browser. Please allow popups for this site."));
      return;
    }

    const win: Window = popup;
    let settled = false;
    const origin = new URL(baseUrl).origin;

    const timer = globalThis.setTimeout(() => {
      if (!settled) {
        settled = true;
        globalThis.removeEventListener("message", onMessage);
        reject(new Error("Banjo request timed out"));
      }
    }, timeoutMs);

    function onMessage(event: MessageEvent<unknown>) {
      if (event.origin !== origin || settled) return;

      const response = event.data as WalletProtocolResponse;

      if (response.action === "ready") {
        win.postMessage(params, origin);
        return;
      }

      settled = true;
      globalThis.clearTimeout(timer);
      globalThis.removeEventListener("message", onMessage);

      if (response.action === "error") {
        const err = new Error(response.error ?? "Banjo request failed");
        (err as Error & { code: number }).code = response.code ?? 4100;
        reject(err);
        return;
      }

      if (response.action === "close") {
        reject(new Error("User rejected the request"));
        return;
      }

      resolve(response as unknown as T);
    }

    globalThis.addEventListener("message", onMessage);
  });
}
