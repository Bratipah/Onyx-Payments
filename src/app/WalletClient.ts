import { connectOneAm, WalletConnection, OneAmNetwork } from "./connector";
import { AgeGateState } from "./types";
import * as pureWitnesses from "../../contract/witnesses";
import { mapContractError, ContractNotReadyError } from "./errors";

// The real, on-chain implementation, wired to the 1AM wallet + ProofStation
// following 1AM's developer guide (https://1am.xyz/developers).
//
// NOTE ON PACKAGE/METHOD NAMES: confirmed against Midnight's current docs
// (levelPrivateStateProvider / indexerPublicDataProvider /
// httpClientProofProvider / FetchZkConfigProvider, and the Contract class's
// `initialState(constructorContext(...))` / `impureCircuits.<name>(context, ...)`
// shape) as of this writing — but 1AM's own ConnectedAPI method names
// (balanceTransaction/submitTransaction) aren't independently verifiable
// from here, so confirm those against 1AM's SDK docs before shipping, and
// pin exact @midnight-ntwrk/midnight-js-* versions in package.json.

// Next.js inlines NEXT_PUBLIC_* vars into the client bundle at build time —
// unlike Vite's import.meta.env, they're read via process.env here.
const CONTRACT_ASSETS_URL: string =
  process.env.NEXT_PUBLIC_CONTRACT_ASSETS_URL ??
  "https://your-app.example/contract/compiled/onyx";

const CONTRACT_MODULE_URL: string =
  process.env.NEXT_PUBLIC_CONTRACT_MODULE_URL ??
  "https://your-app.example/contract/compiled/onyx/contract";

const PRIVATE_STATE_ID = "onyx-payments-private-state";

// Dynamic import that the type-checker won't try to resolve, so the demo
// build never needs the SDK installed until you actually go on-chain.
const load = async (spec: string): Promise<any> => {
  try {
    return await import(/* @vite-ignore */ (spec as string));
  } catch {
    throw new Error(
      `Missing package "${spec}". On-chain mode needs the Midnight SDK packages installed ` +
        `and the compiled contract keys hosted (see the README, "Going on-chain"). ` +
        `Switch to Demo mode to try the full flow right now.`
    );
  }
};

// --- Witness adapter -------------------------------------------------------
// witnesses.ts exports plain functions like `() => [boolean, Uint8Array]`.
// The generated Contract class expects Midnight's actual witness signature:
//   (context: WitnessContext<Ledger, PrivateState>) => [PrivateState, ReturnValue]
// witnesses.ts's own localSecretKey() is the single source of truth for the
// secret key (it persists it via secureStorage) — the adapter just calls
// through to it rather than closing over a separately-generated key, so the
// key used to prove circuits always matches the key private state was
// initialized with.
function buildWitnesses() {
  return {
    localSecretKey: ({ privateState }: any) => [privateState, pureWitnesses.localSecretKey()],
    governmentIdAgeProof: ({ privateState }: any) => {
      const [isOver18, nullifier] = pureWitnesses.governmentIdAgeProof();
      return [privateState, [isOver18, nullifier]];
    },
  };
}

// --- Wallet-backed WalletProvider / MidnightProvider ------------------------
function buildWalletProvider(connection: WalletConnection) {
  const api = connection.api;
  return {
    coinPublicKey: connection.shieldedAddress,
    encryptionPublicKey: connection.shieldedAddress,
    balanceTx: async (tx: unknown, newCoins: unknown) => api.balanceTransaction(tx, newCoins),
    submitTx: async (tx: unknown) => api.submitTransaction(tx),
  };
}

function persistedContractAddressKey(network: OneAmNetwork): string {
  return `onyx:contractAddress:${network}`;
}

export class WalletClient {
  readonly mode = "1am" as const;
  private connection: WalletConnection | null = null;
  private providers: any = null;
  private compiledContract: any = null;
  private contractAddress: string | null = null;

  constructor(private network: OneAmNetwork = "preview") {
    // Rejoin whatever contract this browser deployed/joined last time,
    // instead of forcing a fresh deploy every session. Only instantiate this
    // class inside client components ("use client") — guarded here anyway
    // in case a server component ever imports it during SSR.
    this.contractAddress =
      typeof window !== "undefined"
        ? localStorage.getItem(persistedContractAddressKey(network))
        : null;
  }

  getState(): AgeGateState {
    return {
      deployed: this.contractAddress !== null,
    };
  }

  getContractAddress(): string | null {
    return this.contractAddress;
  }

  // Genuine wallet handshake - works with just the 1AM extension installed.
  async connect(): Promise<WalletConnection> {
    this.connection = await connectOneAm(this.network);
    return this.connection;
  }

  // Build the five providers the Midnight SDK needs, pulling indexer/prover/
  // node URIs straight from the wallet's own configuration so the dApp
  // always talks to the network instance the user's wallet is pointed at.
  private async buildProviders(): Promise<any> {
    if (!this.connection) {
      throw new ContractNotReadyError();
    }
    const { config } = this.connection;

    const [
      { levelPrivateStateProvider },
      { indexerPublicDataProvider },
      { httpClientProofProvider },
      { FetchZkConfigProvider },
    ] = await Promise.all([
      load("@midnight-ntwrk/midnight-js-level-private-state-provider"),
      load("@midnight-ntwrk/midnight-js-indexer-public-data-provider"),
      load("@midnight-ntwrk/midnight-js-http-client-proof-provider"),
      load("@midnight-ntwrk/midnight-js-fetch-zk-config-provider"),
    ]);

    this.providers = {
      privateStateProvider: levelPrivateStateProvider({
        privateStateStoreName: PRIVATE_STATE_ID,
      }),
      publicDataProvider: indexerPublicDataProvider(config.indexerUri, config.indexerWsUri),
      // 1AM does the actual proving via its ProofStation; this just points
      // the SDK at the same prover endpoint the wallet is configured for.
      proofProvider: httpClientProofProvider(config.proverServerUri),
      zkConfigProvider: new FetchZkConfigProvider(CONTRACT_ASSETS_URL),
      walletProvider: buildWalletProvider(this.connection),
      midnightProvider: buildWalletProvider(this.connection),
    };

    return this.providers;
  }

  private async getCompiledContract(): Promise<any> {
    if (this.compiledContract) return this.compiledContract;
    const contractModule = await load(CONTRACT_MODULE_URL);
    this.compiledContract = new contractModule.Contract(buildWitnesses());
    return this.compiledContract;
  }

  private async call<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err) {
      throw mapContractError(err);
    }
  }

  async deploy(): Promise<void> {
    await this.call(async () => {
      await this.buildProviders();
      const { deployContract } = await load("@midnight-ntwrk/midnight-js-contracts");
      const compiledContract = await this.getCompiledContract();
      const secretKey = pureWitnesses.localSecretKey();
      const deployed = await deployContract(this.providers, {
        contract: compiledContract,
        privateStateId: PRIVATE_STATE_ID,
        initialPrivateState: { secretKey },
      });
      this.contractAddress = deployed.deployTxData.public.contractAddress;
      localStorage.setItem(persistedContractAddressKey(this.network), this.contractAddress!);
    });
  }

  // Join an already-deployed contract — the path every user after the first
  // one should take, rather than each user deploying their own instance.
  async join(contractAddress: string): Promise<void> {
    await this.call(async () => {
      await this.buildProviders();
      const { findDeployedContract } = await load("@midnight-ntwrk/midnight-js-contracts");
      const compiledContract = await this.getCompiledContract();
      const secretKey = pureWitnesses.localSecretKey();
      await findDeployedContract(this.providers, {
        contractAddress,
        contract: compiledContract,
        privateStateId: PRIVATE_STATE_ID,
        initialPrivateState: { secretKey },
      });
      this.contractAddress = contractAddress;
      localStorage.setItem(persistedContractAddressKey(this.network), contractAddress);
    });
  }

  // Registers this browser's account as 18+ verified. Returns the account
  // commitment so the UI can display/share it as "your Onyx account ID".
  async registerAsVerifiedAccount(): Promise<Uint8Array> {
    return this.call(async () => {
      if (!this.contractAddress) throw new ContractNotReadyError();
      const { submitCallTx } = await load("@midnight-ntwrk/midnight-js-contracts");
      const result = await submitCallTx(this.providers, {
        contractAddress: this.contractAddress,
        circuitId: "registerAsVerifiedAccount",
        args: [],
      });
      return result.public.result as Uint8Array;
    });
  }

  async deposit(amount: bigint): Promise<void> {
    await this.call(async () => {
      if (!this.contractAddress) throw new ContractNotReadyError();
      const { submitCallTx } = await load("@midnight-ntwrk/midnight-js-contracts");
      await submitCallTx(this.providers, {
        contractAddress: this.contractAddress,
        circuitId: "deposit",
        args: [amount],
      });
    });
  }

  async pay(receiverAccount: Uint8Array, amount: bigint): Promise<void> {
    await this.call(async () => {
      if (!this.contractAddress) throw new ContractNotReadyError();
      const { submitCallTx } = await load("@midnight-ntwrk/midnight-js-contracts");
      await submitCallTx(this.providers, {
        contractAddress: this.contractAddress,
        circuitId: "pay",
        args: [receiverAccount, amount],
      });
    });
  }

  async myBalance(): Promise<bigint> {
    return this.call(async () => {
      if (!this.contractAddress) throw new ContractNotReadyError();
      const { submitCallTx } = await load("@midnight-ntwrk/midnight-js-contracts");
      const result = await submitCallTx(this.providers, {
        contractAddress: this.contractAddress,
        circuitId: "myBalance",
        args: [],
      });
      return result.public.result as bigint;
    });
  }

  async myAccount(): Promise<Uint8Array> {
    // accountOf is a pure circuit — no network round-trip needed, just the
    // local secret key run through the same commitment the chain uses.
    const contract = await this.getCompiledContract();
    return contract.circuits.accountOf(undefined, pureWitnesses.localSecretKey()).result;
  }
}
