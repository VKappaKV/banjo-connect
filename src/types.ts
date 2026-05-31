export type Address = string;
export type Base64 = string;
export type TxHash = string;
export type TxnStr = Base64;
export type SignedTxnStr = Base64;
export type EncodedTransaction = Base64 | Uint8Array;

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

export interface NetworkClient {
  url: string;
  port: string;
  token: string;
}

export interface Network {
  name: string;
  genesisID: string;
  genesisHash?: string;
  algod: NetworkClient;
  indexer?: NetworkClient;
  kmd?: NetworkClient;
  fallback?: {
    algod: NetworkClient;
    indexer: NetworkClient;
  };
  explorer: string;
  nfdUrl?: string;
  inboxRouter?: number;
  lutier?: { app: number; asset: number };
}

export type WalletProtocolAction = "connect" | "sign" | "data" | "network" | "swap";

export type WalletResponseAction = "ready" | "connect" | "signed" | "added" | "error" | "close";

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

export interface AddNetworkRequest {
  action: "network";
  network: unknown;
}

export interface AddNetworkResponse {
  action: "added";
  network: Network;
  networks?: Network[];
}

export interface SwapRequest {
  action: "swap";
  tx1: string;
  tx2: string;
}

export type WalletProtocolRequest = ConnectRequest | SignTransactionsRequest | SignDataRequest | AddNetworkRequest | SwapRequest;

export type WalletProtocolResponse =
  | ReadyResponse
  | CloseResponse
  | ProtocolErrorResponse
  | ConnectResponse
  | SignTransactionsResponse
  | SignDataWalletResponse
  | AddNetworkResponse;
