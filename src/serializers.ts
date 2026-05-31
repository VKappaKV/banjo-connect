import algosdk from "algosdk";

export { bytesToBase64, base64ToBytes } from "algosdk";

export function toBytes(value: string | Uint8Array): Uint8Array {
  return typeof value === "string" ? algosdk.base64ToBytes(value) : new Uint8Array(value);
}

export function normalizeSignedTxns(
  txns: Array<string | Uint8Array | null>,
): (Uint8Array | null)[] {
  return txns.map((entry) => (entry === null ? null : toBytes(entry)));
}

export function normalizeSignDataResponse(response: {
  signature: string | Uint8Array;
  signer: string | Uint8Array;
  authenticatorData?: string | Uint8Array;
}): {
  signature: Uint8Array;
  signer: Uint8Array;
  authenticatorData?: Uint8Array;
} {
  return {
    signature: toBytes(response.signature),
    signer: toBytes(response.signer),
    ...(response.authenticatorData === undefined ? {} : { authenticatorData: toBytes(response.authenticatorData) }),
  };
}

export function serializeSwapRequest(tx1: Uint8Array, tx2: Uint8Array): { tx1: string; tx2: string } {
  return { tx1: algosdk.bytesToBase64(tx1), tx2: algosdk.bytesToBase64(tx2) };
}
