export type Address = string;
export type Base64 = string;
export type TxnStr = Base64;
export type SignedTxnStr = Base64;

export interface MultisigMetadata {
	version: number;
	threshold: number;
	addrs: Address[];
}

export interface WalletTransaction {
	txn: TxnStr;
	authAddr?: Address;
	msig?: MultisigMetadata;
	signers?: Address[];
	stxn?: SignedTxnStr;
	message?: string;
	groupMessage?: string;
}

export interface SignTxnsOpts {
	message?: string;
}

export interface SignDataMetadata {
	scope: number;
	encoding: "base64";
	signer?: string;
	[key: string]: unknown;
}

export interface RawSignDataResponse {
	signature: string;
	signer: string;
	authenticatorData: string;
}

export interface SignDataResponse {
	signature: Uint8Array;
	signer: Uint8Array;
	authenticatorData?: Uint8Array;
}

export type WalletProtocolAction = "connect" | "sign" | "data";

export type WalletResponseAction =
	| "ready"
	| "connect"
	| "signed"
	| "error"
	| "close";

export interface ReadyResponse {
	action: "ready";
}

export interface CloseResponse {
	action: "close";
}

export interface ProtocolErrorResponse {
	action: "error";
	code: number;
	error: string;
	data?: unknown;
}

export interface ConnectRequest {
	action: "connect";
	name?: string;
	genesisID: string;
	debug?: boolean;
}

export interface ConnectResponse {
	action: "connect";
	addrs: string[];
	debug: boolean;
}

export interface SignTransactionsRequest {
	action: "sign";
	txns: WalletTransaction[];
	opts?: SignTxnsOpts;
}

export interface SignTransactionsResponse {
	action: "signed";
	txns: Array<Uint8Array | null>;
}

export interface SignDataRequest {
	action: "data";
	data: string;
	metadata: SignDataMetadata;
	authenticatorData: Uint8Array;
}

export interface SignDataWalletResponse {
	action: "signed";
	signature: Uint8Array;
	signer: string;
	authenticatorData: Uint8Array;
}

export type WalletProtocolRequest =
	| ConnectRequest
	| SignTransactionsRequest
	| SignDataRequest;

export type WalletProtocolResponse =
	| ReadyResponse
	| CloseResponse
	| ProtocolErrorResponse
	| ConnectResponse
	| SignTransactionsResponse
	| SignDataWalletResponse;
