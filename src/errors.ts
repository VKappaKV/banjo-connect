export const protocolErrorCodes = {
  transactionSentByWallet: 4000,
  userRejected: 4001,
  modalRejected: 4100,
  multisigUnsupported: 4200,
  tooManyTransactions: 4201,
  invalidRequest: 4300,
  invalidSignDataScope: 4600,
  failedSignDataDecoding: 4602,
  invalidSignDataSigner: 4603,
  badSignDataJson: 4609,
  failedDomainAuthentication: 4610,
} as const;

export class BanjoConnectError extends Error {
  readonly code: number;
  readonly data?: unknown;

  constructor(message: string, code: number = protocolErrorCodes.invalidRequest, data?: unknown) {
    super(message);
    this.name = "BanjoConnectError";
    this.code = code;
    this.data = data;
  }
}

export class SignTxnsError extends BanjoConnectError {}
export class SignDataError extends BanjoConnectError {}
export class AddNetworkError extends BanjoConnectError {}
export class SwapError extends BanjoConnectError {}

export function toBanjoConnectError(error: unknown): BanjoConnectError {
  if (error instanceof BanjoConnectError) return error;

  if (error instanceof Error) {
    const code =
      typeof (error as Error & { code?: unknown }).code === "number"
        ? (error as Error & { code: number }).code
        : protocolErrorCodes.invalidRequest;
    return new BanjoConnectError(error.message, code);
  }

  return new BanjoConnectError("Banjo request failed", protocolErrorCodes.invalidRequest, error);
}

export function mapProtocolError(
  response: { action: string; code?: number; error?: string; data?: unknown },
): BanjoConnectError {
  const code = response.code ?? protocolErrorCodes.modalRejected;
  const message = response.error ?? "Request rejected";
  return new BanjoConnectError(message, code, response.data);
}
