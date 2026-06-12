import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	buildWebRequestUrl,
	detectExtension,
	extensionRequest,
	openPopup,
	WEB_ROUTES,
	webRequest,
} from "./transport";

describe("transport", () => {
	beforeEach(() => {
		delete (globalThis as { window?: unknown }).window;
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
		delete (globalThis as { window?: unknown }).window;
	});

	describe("detectExtension", () => {
		it("returns false when no window object", () => {
			expect(detectExtension()).toBe(false);
		});

		it("returns false when window.banjo is undefined", () => {
			vi.stubGlobal("window", {});
			expect(detectExtension()).toBe(false);
		});

		it("returns true when window.banjo is a usable provider", () => {
			vi.stubGlobal("window", {
				banjo: { isBanjo: true, request: vi.fn() },
			});
			expect(detectExtension()).toBe(true);
		});

		it("returns false when provider has no request function", () => {
			vi.stubGlobal("window", { banjo: { isBanjo: true } });
			expect(detectExtension()).toBe(false);
		});

		it("returns false when window.banjo.isBanjo is false", () => {
			vi.stubGlobal("window", {
				banjo: { isBanjo: false, request: vi.fn() },
			});
			expect(detectExtension()).toBe(false);
		});
	});

	describe("WEB_ROUTES", () => {
		it("maps all protocol actions", () => {
			expect(WEB_ROUTES.connect).toBe("connect");
			expect(WEB_ROUTES.sign).toBe("sign");
			expect(WEB_ROUTES.data).toBe("sign");
		});
	});

	describe("buildWebRequestUrl", () => {
		it("routes data signing through the sign request page", () => {
			vi.stubGlobal("location", { origin: "https://dapp.example" });

			const url = buildWebRequestUrl("https://banjo.app", {
				id: "req-1",
				action: "data",
				name: "Test dApp",
				data: "base64data",
				metadata: { scope: 1, encoding: "base64" },
				authenticatorData: new Uint8Array(32),
			});

			expect(url).toBe(
				"https://banjo.app/?action=data&requestId=req-1&origin=https%3A%2F%2Fdapp.example&name=Test+dApp#/sign",
			);
		});
	});

	describe("openPopup", () => {
		it("calls window.open with correct dimensions", () => {
			const open = vi.fn<typeof globalThis.open>(() => ({}) as Window);
			vi.stubGlobal("open", open);
			vi.stubGlobal("screen", { width: 1024, height: 768 });

			openPopup("https://banjo.app/connect", "Test dApp");

			expect(open).toHaveBeenCalledOnce();
			const url = open.mock.calls[0][0];
			const features = open.mock.calls[0][2];
			expect(url).toBe("https://banjo.app/connect");
			expect(features).toContain("width=400");
			expect(features).toContain("height=700");
		});
	});

	describe("extensionRequest", () => {
		it("throws when extension not available", () => {
			expect(() => extensionRequest("connect")).toThrow(
				"Banjo extension not available",
			);
		});

		it("calls window.banjo.request with action and payload", async () => {
			const mockRequest = vi.fn().mockResolvedValue(["ADDR1"]);
			vi.stubGlobal("window", {
				banjo: { isBanjo: true, request: mockRequest },
			});

			const result = await extensionRequest("connect", {
				genesisID: "testnet-v1.0",
			});

			expect(mockRequest).toHaveBeenCalledWith({
				action: "connect",
				genesisID: "testnet-v1.0",
			});
			expect(result).toEqual(["ADDR1"]);
		});

		it("sends data signing payloads", async () => {
			const mockRequest = vi.fn().mockResolvedValue({ signature: "sig" });
			vi.stubGlobal("window", {
				banjo: { isBanjo: true, request: mockRequest },
			});

			await extensionRequest("data", { data: "payload" });

			expect(mockRequest).toHaveBeenCalledWith({
				action: "data",
				data: "payload",
			});
		});
	});

	describe("webRequest", () => {
		it("posts the full request payload after the popup is ready", async () => {
			const listeners = new Map<string, EventListener>();
			const addEventListener = vi.fn(
				(type: string, listener: EventListener) => {
					listeners.set(type, listener);
				},
			);
			const removeEventListener = vi.fn();
			const postMessage = vi.fn();
			const open = vi.fn<typeof globalThis.open>(
				() => ({ closed: false, postMessage }) as unknown as Window,
			);
			vi.stubGlobal("addEventListener", addEventListener);
			vi.stubGlobal("removeEventListener", removeEventListener);
			vi.stubGlobal("open", open);
			vi.stubGlobal("screen", { width: 1024, height: 768 });
			vi.stubGlobal("location", { origin: "https://dapp.example" });

			const request = webRequest<{ action: "signed"; txns: [string] }>(
				"https://banjo.app",
				{
					id: "req-1",
					action: "sign",
					name: "Test dApp",
					txns: [{ txn: "base64txn" }],
					opts: { message: "Review this" },
				},
				5_000,
			);

			expect(open).toHaveBeenCalledOnce();
			expect(open.mock.calls[0][0]).toBe(
				"https://banjo.app/?action=sign&requestId=req-1&origin=https%3A%2F%2Fdapp.example&name=Test+dApp#/sign",
			);

			listeners.get("message")?.(
				new MessageEvent("message", {
					origin: "https://banjo.app",
					data: { action: "ready" },
				}),
			);

			expect(postMessage).toHaveBeenCalledWith(
				expect.objectContaining({
					id: "req-1",
					action: "sign",
					name: "Test dApp",
					txns: [{ txn: "base64txn" }],
					opts: { message: "Review this" },
				}),
				"https://banjo.app",
			);

			listeners.get("message")?.(
				new MessageEvent("message", {
					origin: "https://banjo.app",
					data: { action: "signed", txns: ["AQID"] },
				}),
			);

			await expect(request).resolves.toEqual({
				action: "signed",
				txns: ["AQID"],
			});
			expect(removeEventListener).toHaveBeenCalledWith(
				"message",
				expect.any(Function),
			);
		});

		it("rejects when the popup is blocked", async () => {
			vi.stubGlobal(
				"open",
				vi.fn(() => null),
			);
			vi.stubGlobal("screen", { width: 1024, height: 768 });

			await expect(
				webRequest(
					"https://banjo.app",
					{
						id: "req-1",
						action: "connect",
						name: "Test dApp",
						genesisID: "testnet-v1.0",
					},
					5_000,
				),
			).rejects.toThrow("Popup was blocked");
		});
	});
});
