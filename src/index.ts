import { mapProtocolError, protocolErrorCodes, toBanjoConnectError } from "./errors";
import { normalizeSignDataResponse, normalizeSignedTxns, serializeSwapRequest, toBytes } from "./serializers";
import { detectExtension, extensionRequest, webRequest } from "./transport";
import type {
  Address,
  ConnectRequest,
  Network,
  SignDataMetadata,
  SignDataResponse,
  SignTxnsOpts,
  WalletProtocolAction,
  WalletTransaction,
} from "./types";

export interface BanjoConnectOptions {
  siteName?: string;
  baseUrl?: string;
  forceWeb?: boolean;
  debug?: boolean;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 120_000;
const DEFAULT_BASE_URL = "https://banjo.app";

export class BanjoConnect {
  readonly siteName: string;
  readonly baseUrl: string;
  readonly debug: boolean;
  readonly timeoutMs: number;
  private forceWeb: boolean;

  constructor(options: BanjoConnectOptions | string = {}) {
    const normalized = typeof options === "string" ? { siteName: options } : options;
    this.siteName = normalized.siteName ?? "dApp";
    this.baseUrl = normalized.baseUrl ?? DEFAULT_BASE_URL;
    this.forceWeb = normalized.forceWeb ?? false;
    this.debug = normalized.debug ?? false;
    this.timeoutMs = normalized.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  isAvailable(): boolean {
    return !this.forceWeb && detectExtension();
  }

  setForceWeb(forceWeb: boolean): void {
    this.forceWeb = forceWeb;
  }

  async connect(genesisID: string, name?: string): Promise<Address[]> {
    const args = { genesisID, name: name ?? this.siteName, ...(this.debug ? { debug: true } : {}) };

    if (this.forceWeb || !detectExtension()) {
      return this.webRequest<{ addrs: string[] }>("connect", args).then((r) => r.addrs);
    }

    try {
      const response = await extensionRequest<unknown>("connect", args);
      return response as Address[];
    } catch (error) {
      throw toBanjoConnectError(error);
    }
  }

  async signTxns(txns: WalletTransaction[], opts?: SignTxnsOpts): Promise<(Uint8Array | null)[]> {
    if (this.forceWeb || !detectExtension()) {
      const response = await this.webRequest<{ txns: Array<string | null> }>("sign", {
        txns: JSON.stringify(txns),
        ...(opts?.message ? { message: opts.message } : {}),
      });
      return normalizeSignedTxns(response.txns);
    }

    try {
      const response = await extensionRequest<Array<string | null>>("sign", { txns, opts });
      return normalizeSignedTxns(response);
    } catch (error) {
      throw toBanjoConnectError(error);
    }
  }

  async signData(
    data: string,
    metadata: SignDataMetadata,
    authenticatorData?: Uint8Array,
  ): Promise<SignDataResponse> {
    const authData = authenticatorData ?? new Uint8Array(32);
    const args = { data, metadata, authenticatorData: authData };

    if (this.forceWeb || !detectExtension()) {
      const response = await this.webRequest<{
        signature: string;
        signer: string;
        authenticatorData?: string;
      }>("data", {
        data: typeof data === "string" ? data : JSON.stringify(data),
        scope: String(metadata.scope),
        encoding: metadata.encoding,
        ...(metadata.signer ? { signer: metadata.signer } : {}),
      });
      return normalizeSignDataResponse(response);
    }

    try {
      const response = await extensionRequest<{
        signature: string | Uint8Array;
        signer: string | Uint8Array;
        authenticatorData?: string | Uint8Array;
      }>("data", args);
      return normalizeSignDataResponse(response);
    } catch (error) {
      throw toBanjoConnectError(error);
    }
  }

  async addNetwork(network: Network): Promise<void> {
    if (this.forceWeb || !detectExtension()) {
      await this.webRequest("network", { network: JSON.stringify(network) });
      return;
    }

    try {
      await extensionRequest("network", { network });
    } catch (error) {
      throw toBanjoConnectError(error);
    }
  }

  async swap(tx1: Uint8Array, tx2: Uint8Array): Promise<unknown> {
    const serialized = serializeSwapRequest(tx1, tx2);

    if (this.forceWeb || !detectExtension()) {
      return this.webRequest("swap", serialized);
    }

    try {
      return await extensionRequest("swap", serialized);
    } catch (error) {
      throw toBanjoConnectError(error);
    }
  }

  private async webRequest<T>(action: WalletProtocolAction, params: Record<string, unknown>): Promise<T> {
    const stringParams: Record<string, string> = {};
    for (const [key, value] of Object.entries(params)) {
      stringParams[key] = typeof value === "string" ? value : JSON.stringify(value);
    }
    stringParams.name = this.siteName;

    try {
      return await webRequest<T>(this.baseUrl, action, stringParams, this.timeoutMs);
    } catch (error) {
      throw toBanjoConnectError(error);
    }
  }
}

export default BanjoConnect;

export * from "./errors";
export * from "./serializers";
export * from "./transport";
export * from "./types";
