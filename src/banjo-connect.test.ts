import algosdk from "algosdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import BanjoConnect, {
	BanjoConnectError,
	type WalletTransaction,
} from "./index";

describe("BanjoConnect", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	describe("constructor", () => {
		it("accepts string as siteName", () => {
			const bc = new BanjoConnect("My dApp");
			expect(bc.siteName).toBe("My dApp");
		});

		it("accepts options object", () => {
			const bc = new BanjoConnect({
				siteName: "Test",
				debug: true,
				timeoutMs: 5000,
			});
			expect(bc.siteName).toBe("Test");
			expect(bc.debug).toBe(true);
			expect(bc.timeoutMs).toBe(5000);
		});

		it("uses defaults when no options given", () => {
			const bc = new BanjoConnect();
			expect(bc.siteName).toBe("dApp");
			expect(bc.debug).toBe(false);
			expect(bc.timeoutMs).toBe(120_000);
		});
	});

	describe("isAvailable", () => {
		it("returns false when no extension", () => {
			const bc = new BanjoConnect();
			expect(bc.isAvailable()).toBe(false);
		});

		it("returns true when extension present", () => {
			vi.stubGlobal("window", {
				banjo: { isBanjo: true, request: vi.fn() },
			});
			const bc = new BanjoConnect();
			expect(bc.isAvailable()).toBe(true);
		});

		it("returns false when forceWeb is true", () => {
			const bc = new BanjoConnect({ forceWeb: true });
			expect(bc.isAvailable()).toBe(false);
		});
	});

	describe("connect", () => {
		it("uses extension when available", async () => {
			const mockRequest = vi.fn().mockResolvedValue(["ADDR1", "ADDR2"]);
			vi.stubGlobal("window", {
				banjo: { isBanjo: true, request: mockRequest },
			});
			const bc = new BanjoConnect("Test dApp");

			const addresses = await bc.connect("testnet-v1.0");

			expect(mockRequest).toHaveBeenCalledWith({
				action: "connect",
				genesisID: "testnet-v1.0",
				name: "Test dApp",
			});
			expect(addresses).toEqual(["ADDR1", "ADDR2"]);
		});

		it("throws BanjoConnectError wrapping extension errors", async () => {
			const mockRequest = vi
				.fn()
				.mockRejectedValue(new Error("extension error"));
			vi.stubGlobal("window", {
				banjo: { isBanjo: true, request: mockRequest },
			});
			const bc = new BanjoConnect();

			await expect(bc.connect("testnet-v1.0")).rejects.toThrow(
				BanjoConnectError,
			);
		});

		it("falls back to the web popup when no extension is installed", async () => {
			const listeners = new Map<string, EventListener>();
			const addEventListener = vi.fn(
				(type: string, listener: EventListener) => {
					listeners.set(type, listener);
				},
			);
			const postMessage = vi.fn();
			const open = vi.fn<typeof globalThis.open>(
				() => ({ closed: false, postMessage }) as unknown as Window,
			);
			vi.stubGlobal("addEventListener", addEventListener);
			vi.stubGlobal("removeEventListener", vi.fn());
			vi.stubGlobal("open", open);
			vi.stubGlobal("screen", { width: 1024, height: 768 });
			vi.stubGlobal("location", { origin: "https://dapp.example" });
			const bc = new BanjoConnect("Test dApp");

			const connect = bc.connect("testnet-v1.0");

			expect(open.mock.calls[0][0]).toContain("action=connect");
			expect(open.mock.calls[0][0]).toContain("#/connect");

			listeners.get("message")?.(
				new MessageEvent("message", {
					origin: "https://banjo.app",
					data: { action: "ready" },
				}),
			);
			expect(postMessage).toHaveBeenCalledWith(
				expect.objectContaining({
					action: "connect",
					genesisID: "testnet-v1.0",
					name: "Test dApp",
				}),
				"https://banjo.app",
			);

			listeners.get("message")?.(
				new MessageEvent("message", {
					origin: "https://banjo.app",
					data: { action: "connect", addrs: ["ADDR1"], debug: false },
				}),
			);

			await expect(connect).resolves.toEqual(["ADDR1"]);
		});
	});

	describe("signTxns", () => {
		it("uses extension and normalizes response", async () => {
			const signedBytes = algosdk.bytesToBase64(new Uint8Array([1, 2, 3]));
			const mockRequest = vi.fn().mockResolvedValue([signedBytes, null]);
			vi.stubGlobal("window", {
				banjo: { isBanjo: true, request: mockRequest },
			});
			const bc = new BanjoConnect();

			const result = await bc.signTxns([
				{ txn: "base64txn" },
			] as WalletTransaction[]);

			expect(result[0]).toEqual(new Uint8Array([1, 2, 3]));
			expect(result[1]).toBeNull();
		});
	});

	describe("signData", () => {
		it("uses extension and normalizes response", async () => {
			const mockRequest = vi.fn().mockResolvedValue({
				signature: algosdk.bytesToBase64(new Uint8Array([1, 2, 3])),
				signer: algosdk.bytesToBase64(new Uint8Array([4, 5, 6])),
				authenticatorData: algosdk.bytesToBase64(new Uint8Array([7, 8, 9])),
			});
			vi.stubGlobal("window", {
				banjo: { isBanjo: true, request: mockRequest },
			});
			const bc = new BanjoConnect();

			const result = await bc.signData(
				"base64data",
				{ scope: 1, encoding: "base64" },
				new Uint8Array(32),
			);

			expect(result.signature).toEqual(new Uint8Array([1, 2, 3]));
			expect(result.signer).toEqual(new Uint8Array([4, 5, 6]));
			expect(result.authenticatorData).toEqual(new Uint8Array([7, 8, 9]));
		});
	});

	describe("setForceWeb", () => {
		it("toggles forceWeb flag", () => {
			const bc = new BanjoConnect();
			expect(bc.isAvailable()).toBe(false);
			vi.stubGlobal("window", {
				banjo: { isBanjo: true, request: vi.fn() },
			});
			expect(bc.isAvailable()).toBe(true);
			bc.setForceWeb(true);
			expect(bc.isAvailable()).toBe(false);
		});
	});
});
