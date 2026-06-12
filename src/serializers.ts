import algosdk from "algosdk";

export { base64ToBytes, bytesToBase64 } from "algosdk";

export function toBytes(value: string | Uint8Array): Uint8Array {
	return typeof value === "string"
		? algosdk.base64ToBytes(value)
		: new Uint8Array(value);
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
		...(response.authenticatorData === undefined
			? {}
			: { authenticatorData: toBytes(response.authenticatorData) }),
	};
}
