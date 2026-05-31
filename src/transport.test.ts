import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { detectExtension, extensionRequest, openPopup, WEB_ROUTES } from "./transport";

describe("transport", () => {
  beforeEach(() => {
    delete (globalThis as { window?: unknown }).window;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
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

    it("returns true when window.banjo.isBanjo is true", () => {
      vi.stubGlobal("window", { banjo: { isBanjo: true } });
      expect(detectExtension()).toBe(true);
    });

    it("returns false when window.banjo.isBanjo is false", () => {
      vi.stubGlobal("window", { banjo: { isBanjo: false } });
      expect(detectExtension()).toBe(false);
    });
  });

  describe("WEB_ROUTES", () => {
    it("maps all protocol actions", () => {
      expect(WEB_ROUTES.connect).toBe("connect");
      expect(WEB_ROUTES.sign).toBe("sign");
      expect(WEB_ROUTES.data).toBe("auth");
      expect(WEB_ROUTES.network).toBe("network");
      expect(WEB_ROUTES.swap).toBe("swap");
    });
  });

  describe("openPopup", () => {
    it("calls window.open with correct dimensions", () => {
      const open = vi.fn<typeof globalThis.open>(() => ({} as Window));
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
      expect(() => extensionRequest("connect")).toThrow("Banjo extension not available");
    });

    it("calls window.banjo.request with action and payload", async () => {
      const mockRequest = vi.fn().mockResolvedValue(["ADDR1"]);
      vi.stubGlobal("window", { banjo: { isBanjo: true, request: mockRequest } });

      const result = await extensionRequest("connect", { genesisID: "testnet-v1.0" });

      expect(mockRequest).toHaveBeenCalledWith({ action: "connect", genesisID: "testnet-v1.0" });
      expect(result).toEqual(["ADDR1"]);
    });

    it("sends request without payload for simple actions", async () => {
      const mockRequest = vi.fn().mockResolvedValue(undefined);
      vi.stubGlobal("window", { banjo: { isBanjo: true, request: mockRequest } });

      await extensionRequest("network", { network: { name: "test" } });

      expect(mockRequest).toHaveBeenCalledWith({ action: "network", network: { name: "test" } });
    });
  });
});
