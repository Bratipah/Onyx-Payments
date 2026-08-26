// Runs the compiled onyx.compact circuits directly through
// @midnight-ntwrk/compact-runtime — no proof server, no wallet, no network.
// This is the same pattern Midnight's own tutorials use for contract unit
// tests: real circuit logic and real ledger transitions, just without proof
// generation, so it's fast enough to run on every commit.
//
// Prerequisite: `compact compile src/onyx.compact src/managed/onyx` must
// have been run first so `./managed/onyx/contract/index.js` exists.

import {
  type CircuitContext,
  constructorContext,
  createCircuitContext,
  sampleContractAddress,
} from "@midnight-ntwrk/compact-runtime";
// Adjust this import to wherever `compact compile` wrote the generated API.
import { Contract, ledger, type Ledger } from "../../contract/index.js";
import * as pureWitnesses from "../../contract/witnesses.js";

export type OnyxPrivateState = {
  readonly secretKey: Uint8Array;
};

// Wraps witnesses.ts's plain functions into the (context) => [privateState, value]
// shape the generated Contract expects. See WalletClient.ts for the same
// adapter used in the real on-chain path — keep the two in sync.
function buildWitnesses(secretKey: Uint8Array) {
  return {
    localSecretKey: ({
      privateState,
    }: {
      privateState: OnyxPrivateState;
    }): [OnyxPrivateState, Uint8Array] => [privateState, secretKey],

    governmentIdAgeProof: ({
      privateState,
    }: {
      privateState: OnyxPrivateState;
    }): [OnyxPrivateState, [boolean, Uint8Array]] => {
      const [isOver18, nullifier] = pureWitnesses.governmentIdAgeProof();
      return [privateState, [isOver18, nullifier]];
    },
  };
}

export class OnyxSimulator {
  readonly contract: Contract<OnyxPrivateState>;
  private readonly contractAddress = sampleContractAddress();
  private readonly coinPublicKey = "0".repeat(64);
  circuitContext: CircuitContext<OnyxPrivateState>;

  constructor(private readonly secretKey: Uint8Array) {
    this.contract = new Contract<OnyxPrivateState>(buildWitnesses(secretKey));

    const initial = this.contract.initialState(
      constructorContext<OnyxPrivateState>({ secretKey }, this.coinPublicKey)
    );

    this.circuitContext = createCircuitContext<OnyxPrivateState>(
      this.contractAddress,
      this.coinPublicKey,
      initial.currentContractState,
      initial.currentPrivateState
    );
  }

  get account(): Uint8Array {
    return this.contract.circuits.accountOf(this.circuitContext, this.secretKey).result;
  }

  getLedger(): Ledger {
    return ledger(this.circuitContext.currentQueryContext.state);
  }

  register(): Uint8Array {
    const { context, result } = this.contract.impureCircuits.registerAsVerifiedAccount(
      this.circuitContext
    );
    this.circuitContext = context;
    return result;
  }

  deposit(amount: bigint): void {
    this.circuitContext = this.contract.impureCircuits.deposit(this.circuitContext, amount).context;
  }

  pay(receiverAccount: Uint8Array, amount: bigint): void {
    this.circuitContext = this.contract.impureCircuits.pay(
      this.circuitContext,
      receiverAccount,
      amount
    ).context;
  }

  myBalance(): bigint {
    return this.contract.impureCircuits.myBalance(this.circuitContext).result;
  }
}

export function freshSecretKey(seed: number): Uint8Array {
  // Deterministic per-test-user keys so tests are reproducible.
  const key = new Uint8Array(32);
  key[0] = seed;
  return key;
}
