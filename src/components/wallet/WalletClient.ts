import { connectOneAm, WalletConnection, OneAmNetwork } from "./connector";
import { AgeGateState } from "./types";



// The real, on-chain implementation, wired to the 1AM wallet + ProofStation
// following 1AM's developer guide (https://1am.xyz/developers).
//
// - connect()    : genuine wallet handshake (needs only the 1AM extension).
// - deploy()     : builds the five Midnight providers and deploys the compiled
//                  proof-of-age contract through the wallet (dust-free).

//
// Going live needs two things from you (see README "Going on-chain"):
//   1. npm install the @midnight-ntwrk/* SDK packages.
//   2. Host the compiled contract keys (from `npm run compact`) at a CORS-
//      enabled URL and point VITE_CONTRACT_ASSETS_URL at it.
// The @midnight imports are dynamic + specifier-cast so the demo build never
// requires them; they load only when you actually go on-chain.

const CONTRACT_ASSETS_URL: string =
  (import.meta as any).env?.VITE_CONTRACT_ASSETS_URL ??
  "https://your-app.example/contract/compiled/proof-of-age";

// Dynamic import that the type-checker won't try to resolve (so the bundled
// demo doesn't need the SDK installed).
const load = async (spec: string): Promise<any> => {
  try {
    return await import(/* @vite-ignore */ (spec as string));
  } catch {
    throw new Error(
      "On-chain mode needs the Midnight SDK packages installed and the compiled keys hosted (see the README, \"Going on-chain\"). Switch to Demo mode to try the full flow right now."
    );
  }
};

export class WalletClient {
  readonly mode = "1am" as const;
  private connection: WalletConnection | null = null;
  private providers: any = null;
  private compiledContract: any = null;
  private contractAddress: string | null = null;

  // A fresh pseudonymous identity for this session.
  private secretKey = crypto.getRandomValues(new Uint8Array(32));

  constructor(private network: OneAmNetwork = "preview") {}

  getState(): AgeGateState {
    return {
      deployed: this.contractAddress !== null,
    };
  }

  // Genuine wallet handshake - works with just the 1AM extension installed.
  async connect(): Promise<WalletConnection> {
    this.connection = await connectOneAm(this.network);
    return this.connection;
  }

  // Build the five providers the Midnight SDK needs, delegating proving + dust
  // sponsorship to the 1AM wallet / ProofStation. (Per 1AM's developer guide.)
  private async buildProviders(): Promise<any> {
  }

  private async getCompiledContract(): Promise<any> {
  }
  
  async deploy(currentYear: number): Promise<void> {
    await this.buildProviders();
    const { deployContract } = await load("@midnight-ntwrk/midnight-js-contracts");
    const compiledContract = await this.getCompiledContract();
    const deployed = await deployContract(this.providers, {
      compiledContract,
      args: [BigInt(currentYear)],
      privateState: { secretKey: this.secretKey}
    });
    this.contractAddress = deployed.deployTxData.public.contractAddress;

  }

  async verifyAge(birthYear: number): Promise<void> {
    if (!this.contractAddress) throw new Error("Deploy the gate first.");
    const { submitCallTx } = await load("@midnight-ntwrk/midnight-js-contracts");
    await submitCallTx(this.providers, {
      compiledContract: await this.getCompiledContract(),
      contractAddress: this.contractAddress,
      circuitId: "verifyAge",
      args: [],
      privateState: { secretKey: this.secretKey, birthYear: BigInt(birthYear) }
    });
  }

}
