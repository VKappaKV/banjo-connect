import algosdk from "algosdk";
import { describe, expect, it } from "vitest";
import { normalizeSignDataResponse, normalizeSignedTxns, serializeSwapRequest, toBytes } from "./serializers";

describe("serializers", () => {
  it("converts base64 string to bytes", () => {
    const bytes = new Uint8Array([1, 2, 3, 255]);
    const b64 = algosdk.bytesToBase64(bytes);
    expect(toBytes(b64)).toEqual(bytes);
  });

  it("passes through Uint8Array", () => {
    const bytes = new Uint8Array([10, 20, 30]);
    expect(toBytes(bytes)).toEqual(bytes);
  });

  it("normalizes signed txns with mix of string and null", () => {
    const result = normalizeSignedTxns([algosdk.bytesToBase64(new Uint8Array([7])), null]);
    expect(result[0]).toEqual(new Uint8Array([7]));
    expect(result[1]).toBeNull();
  });

  it("normalizes signed txns with Uint8Array entries", () => {
    const result = normalizeSignedTxns([new Uint8Array([1, 2]), null, new Uint8Array([3])]);
    expect(result[0]).toEqual(new Uint8Array([1, 2]));
    expect(result[1]).toBeNull();
    expect(result[2]).toEqual(new Uint8Array([3]));
  });

  it("normalizes sign data response from extension format", () => {
    const result = normalizeSignDataResponse({
      signature: algosdk.bytesToBase64(new Uint8Array([1, 2, 3])),
      signer: algosdk.bytesToBase64(new Uint8Array([4, 5, 6])),
      authenticatorData: algosdk.bytesToBase64(new Uint8Array([7, 8, 9])),
    });
    expect(result.signature).toEqual(new Uint8Array([1, 2, 3]));
    expect(result.signer).toEqual(new Uint8Array([4, 5, 6]));
    expect(result.authenticatorData).toEqual(new Uint8Array([7, 8, 9]));
  });

  it("normalizes sign data response without authenticatorData", () => {
    const result = normalizeSignDataResponse({
      signature: new Uint8Array([1, 2, 3]),
      signer: new Uint8Array([4, 5, 6]),
    });
    expect(result.signature).toEqual(new Uint8Array([1, 2, 3]));
    expect(result.signer).toEqual(new Uint8Array([4, 5, 6]));
    expect(result.authenticatorData).toBeUndefined();
  });

  it("serializes swap request", () => {
    const tx1 = new Uint8Array([1, 2, 3]);
    const tx2 = new Uint8Array([4, 5, 6]);
    const result = serializeSwapRequest(tx1, tx2);
    expect(result).toEqual({
      tx1: algosdk.bytesToBase64(tx1),
      tx2: algosdk.bytesToBase64(tx2),
    });
  });
});
