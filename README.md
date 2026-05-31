# banjo-connect

Framework-independent TypeScript connector for Algorand dApps that need to communicate with [Banjo wallet](https://banjo.app).

- **Extension mode** — automatically detects the Banjo browser extension via `window.banjo`
- **Web fallback** — opens Banjo web app in a popup when the extension is unavailable (`forceWeb` or no extension)
- **Strongly typed** — all protocol types are exported from the package root
- **No framework dependency** — works with any frontend framework (React, Svelte, Vue, vanilla JS)

## Install

```sh
pnpm add banjo-connect
```

```sh
npm install banjo-connect
```

```sh
yarn add banjo-connect
```

## Quick Start

```ts
import BanjoConnect from "banjo-connect";

const banjo = new BanjoConnect({ siteName: "My dApp" });

// Connect
const addresses = await banjo.connect("testnet-v1.0");
console.log("Connected:", addresses);

// Sign transactions
const signedTxns = await banjo.signTxns([
  { txn: "base64-encoded-transaction" },
]);
console.log("Signed:", signedTxns[0]);

// Sign data (SIWA authentication)
const response = await banjo.signData(
  "base64-encoded-json-data",
  { scope: 1, encoding: "base64" },
);

// Add network
await banjo.addNetwork({
  name: "MyNetwork",
  genesisID: "mynet-v1.0",
  algod: { url: "https://mynet-api.nodely.dev", port: "", token: "" },
  explorer: "https://mynet.loexplorer.io",
});

// Atomic swap
await banjo.swap(txn1Bytes, txn2Bytes);
```

## API

### `new BanjoConnect(options)`

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `siteName` | `string` | `"dApp"` | Name shown in Banjo wallet prompts |
| `baseUrl` | `string` | `"https://banjo.app"` | Banjo web app URL for popup fallback |
| `forceWeb` | `boolean` | `false` | Skip extension detection, always use popup |
| `debug` | `boolean` | `false` | Enable debug mode in Banjo |
| `timeoutMs` | `number` | `120000` | Popup request timeout (2 minutes) |

### `banjo.isAvailable(): boolean`

Returns `true` when the Banjo extension is detected and `forceWeb` is not set.

### `banjo.connect(genesisID: string, name?: string): Promise<string[]>`

Connect to Banjo wallet for the given network. Returns the selected account addresses.

### `banjo.signTxns(txns: WalletTransaction[], opts?: SignTxnsOpts): Promise<(Uint8Array | null)[]>`

Sign one or more transactions. Returns an array of signed transaction bytes (or `null` for transactions that were not signed).

### `banjo.signData(data: string, metadata: SignDataMetadata, authenticatorData?: Uint8Array): Promise<SignDataResponse>`

Sign data using the SIWA (Sign-In With Algorand) protocol. Returns the signature, signer, and authenticator data as `Uint8Array`.

### `banjo.addNetwork(network: Network): Promise<void>`

Add a custom Algorand network configuration to Banjo wallet.

### `banjo.swap(tx1: Uint8Array, tx2: Uint8Array): Promise<unknown>`

Send an atomic swap request involving two unsigned transactions.

### `banjo.request(action: string, payload?: Record<string, unknown>): Promise<T>`

Low-level generic request to the Banjo wallet. Only available in extension mode.

## Error Handling

All methods throw typed errors:

```ts
import BanjoConnect, {
  BanjoConnectError,
  SignTxnsError,
  SignDataError,
  AddNetworkError,
  SwapError,
} from "banjo-connect";

try {
  const addresses = await banjo.connect("testnet-v1.0");
} catch (error) {
  if (error instanceof BanjoConnectError) {
    console.error(`Error ${error.code}: ${error.message}`, error.data);
  }
}
```

Error codes match the Banjo protocol (e.g., `4001` for user rejection, `4100` for modal rejection).

## Extension vs Web Fallback

By default, `banjo-connect` automatically detects the Banjo browser extension:

- If `window.banjo?.isBanjo === true` is detected, all requests go through the extension.
- If no extension is found, `banjo-connect` opens a popup to `baseUrl` configured in the constructor.
- Set `forceWeb: true` to always use the popup (useful during development).

> **Popup warning**: When using web fallback mode, always call `connect()`, `signTxns()`, etc. from a user gesture (button click) so browsers do not block the popup.

## Types

```ts
import type {
  Address, Base64, TxHash, TxnStr, SignedTxnStr,
  WalletTransaction, MultisigMetadata, SignTxnsOpts,
  SignDataMetadata, SignDataResponse,
  Network, NetworkClient,
  WalletProtocolAction, WalletProtocolResponse,
} from "banjo-connect";
```

See [`src/types.ts`](src/types.ts) for the complete type definitions matching the Banjo protocol.

## Development

```sh
pnpm install
pnpm run check    # TypeScript type check
pnpm run build    # Build ESM, CJS, and declarations
pnpm run test     # Run Vitest test suite
pnpm pack         # Create tarball for local testing
```

## License

ISC
