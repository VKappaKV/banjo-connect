import { describe, expect, it } from "vitest";
import {
  AddNetworkError,
  BanjoConnectError,
  mapProtocolError,
  protocolErrorCodes,
  SignDataError,
  SignTxnsError,
  SwapError,
  toBanjoConnectError,
} from "./errors";

describe("errors", () => {
  it("creates BanjoConnectError with code and data", () => {
    const error = new BanjoConnectError("test error", 4001, { foo: "bar" });
    expect(error.message).toBe("test error");
    expect(error.code).toBe(4001);
    expect(error.data).toEqual({ foo: "bar" });
    expect(error.name).toBe("BanjoConnectError");
  });

  it("creates subclass errors", () => {
    expect(new SignTxnsError("sign failed", 4201)).toBeInstanceOf(BanjoConnectError);
    expect(new SignDataError("sign data failed", 4600)).toBeInstanceOf(BanjoConnectError);
    expect(new AddNetworkError("add network failed", 4300)).toBeInstanceOf(BanjoConnectError);
    expect(new SwapError("swap failed", 4300)).toBeInstanceOf(BanjoConnectError);
  });

  it("wraps Error in toBanjoConnectError", () => {
    const result = toBanjoConnectError(new Error("something broke"));
    expect(result).toBeInstanceOf(BanjoConnectError);
    expect(result.message).toBe("something broke");
    expect(result.code).toBe(protocolErrorCodes.invalidRequest);
  });

  it("passes through BanjoConnectError", () => {
    const original = new BanjoConnectError("already wrapped", 4001);
    expect(toBanjoConnectError(original)).toBe(original);
  });

  it("wraps non-Error values", () => {
    const result = toBanjoConnectError("string error");
    expect(result.message).toBe("Banjo request failed");
    expect(result.data).toBe("string error");
  });

  it("maps protocol error response", () => {
    const result = mapProtocolError({ action: "error", code: 4100, error: "User rejected" });
    expect(result.message).toBe("User rejected");
    expect(result.code).toBe(4100);
  });

  it("maps protocol close to default modal rejected", () => {
    const result = mapProtocolError({ action: "close" });
    expect(result.code).toBe(4100);
    expect(result.message).toBe("Request rejected");
  });
});
