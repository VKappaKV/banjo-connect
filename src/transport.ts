import { protocolErrorCodes } from "./errors";
import type {
	WalletProtocolAction,
	WalletProtocolRequest,
	WalletProtocolResponse,
} from "./types";

type BanjoProvider = {
	isBanjo?: boolean;
	request?: (request: Record<string, unknown>) => unknown;
};

type WebProtocolRequest = WalletProtocolRequest & {
	id?: string;
	name?: string;
};

export const WEB_ROUTES: Record<WalletProtocolAction, string> = {
	connect: "connect",
	sign: "sign",
	data: "sign",
};

function banjoProvider(): BanjoProvider | undefined {
	return (
		globalThis as typeof globalThis & {
			window?: { banjo?: BanjoProvider };
		}
	).window?.banjo;
}

export function detectExtension(): boolean {
	const provider = banjoProvider();
	return provider?.isBanjo === true && typeof provider.request === "function";
}

export function extensionRequest<T>(
	action: WalletProtocolAction,
	payload?: Record<string, unknown>,
): Promise<T> {
	const banjo = banjoProvider();
	if (!banjo?.request) throw new Error("Banjo extension not available");

	return banjo.request({ action, ...payload }) as Promise<T>;
}

export function openPopup(url: string, siteName?: string): Window | null {
	if (typeof globalThis.open !== "function") return null;

	const width = 400;
	const height = 700;
	const left = (globalThis.screen?.width ?? 1024) / 2 - width / 2;
	const top = (globalThis.screen?.height ?? 768) / 2 - height / 2;
	const features = `width=${width},height=${height},left=${left},top=${top},popup=1`;
	return globalThis.open(url, siteName ?? "Banjo", features);
}

function requestId(): string {
	const crypto = globalThis.crypto as Crypto | undefined;
	if (typeof crypto?.randomUUID === "function") return crypto.randomUUID();

	return `web-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function errorWithCode(message: string, code: number, data?: unknown): Error {
	const error = new Error(message) as Error & { code?: number; data?: unknown };
	error.code = code;
	if (data !== undefined) error.data = data;
	return error;
}

function openerOrigin(): string | undefined {
	try {
		return globalThis.location?.origin;
	} catch {
		return undefined;
	}
}

export function buildWebRequestUrl(
	baseUrl: string,
	request: WebProtocolRequest,
): string {
	const route = WEB_ROUTES[request.action];
	const url = new URL(baseUrl);
	const query = new URLSearchParams({
		action: request.action,
		requestId: request.id ?? requestId(),
	});
	const origin = openerOrigin();

	if (origin) query.set("origin", origin);
	if (request.name) query.set("name", request.name);
	if (request.action === "connect") query.set("genesisID", request.genesisID);

	url.search = query.toString();
	url.hash = `/${route}`;

	return url.toString();
}

export function webRequest<T>(
	baseUrl: string,
	request: WebProtocolRequest,
	timeoutMs: number,
): Promise<T> {
	const id = request.id ?? requestId();
	const payload = { ...request, id };
	const url = buildWebRequestUrl(baseUrl, payload);

	return new Promise((resolve, reject) => {
		const popup = openPopup(url, request.name);
		if (!popup) {
			reject(
				errorWithCode(
					"Popup was blocked by the browser. Please allow popups for this site.",
					protocolErrorCodes.invalidRequest,
				),
			);
			return;
		}

		const win: Window = popup;
		let settled = false;
		const origin = new URL(baseUrl).origin;

		function cleanup() {
			globalThis.clearTimeout(timer);
			globalThis.clearInterval(closePoll);
			globalThis.removeEventListener("message", onMessage);
		}

		const timer = globalThis.setTimeout(() => {
			if (!settled) {
				settled = true;
				cleanup();
				reject(
					errorWithCode(
						"Banjo request timed out",
						protocolErrorCodes.modalRejected,
					),
				);
			}
		}, timeoutMs);

		const closePoll = globalThis.setInterval(() => {
			if (settled || !win.closed) return;

			settled = true;
			cleanup();
			reject(
				errorWithCode(
					"Banjo popup was closed before the request completed",
					protocolErrorCodes.modalRejected,
				),
			);
		}, 500);

		function onMessage(event: MessageEvent<unknown>) {
			if (event.origin !== origin || settled) return;

			const response = event.data as WalletProtocolResponse;

			if (response.action === "ready") {
				win.postMessage(payload, origin);
				return;
			}

			settled = true;
			cleanup();

			if (response.action === "error") {
				const err = errorWithCode(
					response.error ?? "Banjo request failed",
					response.code ?? protocolErrorCodes.modalRejected,
					response.data,
				);
				reject(err);
				return;
			}

			if (response.action === "close") {
				reject(
					errorWithCode(
						"User rejected the request",
						protocolErrorCodes.modalRejected,
					),
				);
				return;
			}

			resolve(response as unknown as T);
		}

		globalThis.addEventListener("message", onMessage);
	});
}
