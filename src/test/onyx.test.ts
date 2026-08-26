// Run with: npx vitest run onyx.test.ts
//
// witnesses.ts reads `secureStorage` / `localIdVault` as ambient globals
// (real implementations would be the OS keychain / a document vault). In
// tests we stub them in-memory so governmentIdAgeProof() has something to
// read without touching real device storage.

import { beforeEach, describe, expect, it } from "vitest";
import { OnyxSimulator, freshSecretKey } from "../app/onyx-simulator";

type FakeDoc = { dateOfBirth: string; documentNumber: string } | null;

function stubIdVault(doc: FakeDoc) {
  let current = doc;
  (globalThis as any).localIdVault = {
    getStoredGovernmentId: () => current,
  };
  (globalThis as any).secureStorage = {
    get: () => null,
    set: () => undefined,
  };
  return {
    setDoc: (d: FakeDoc) => {
      current = d;
    },
  };
}

const ADULT_DOC = { dateOfBirth: "1990-01-01", documentNumber: "X1234567" };
const MINOR_DOC = { dateOfBirth: `${new Date().getFullYear() - 10}-01-01`, documentNumber: "M7654321" };

describe("onyx.compact", () => {
  let vault: ReturnType<typeof stubIdVault>;

  beforeEach(() => {
    vault = stubIdVault(ADULT_DOC);
  });

  it("registers an adult account and marks it age-verified", () => {
    const sender = new OnyxSimulator(freshSecretKey(1));
    vault.setDoc(ADULT_DOC);
    const account = sender.register();

    const ledger = sender.getLedger();
    expect(ledger.ageVerifiedAccounts.member(account)).toBe(true);
  });

  it("rejects registration for a document proving under-18", () => {
    const minor = new OnyxSimulator(freshSecretKey(2));
    vault.setDoc(MINOR_DOC);

    expect(() => minor.register()).toThrow(/must be 18 or older/i);
  });

  it("rejects a second registration with the same ID nullifier", () => {
    // Same underlying document (nullifier), two different secret keys —
    // simulates someone trying to spin up a second pseudonymous account
    // with the same physical ID.
    const first = new OnyxSimulator(freshSecretKey(3));
    vault.setDoc(ADULT_DOC);
    first.register();

    const second = new OnyxSimulator(freshSecretKey(4));
    vault.setDoc(ADULT_DOC);
    expect(() => second.register()).toThrow(/already been used to register/i);
  });

  it("rejects deposits from an unregistered account", () => {
    const user = new OnyxSimulator(freshSecretKey(5));
    expect(() => user.deposit(100n)).toThrow(/must complete 18\+ verification/i);
  });

  it("accepts a deposit after registration and updates the balance", () => {
    const user = new OnyxSimulator(freshSecretKey(6));
    vault.setDoc(ADULT_DOC);
    user.register();
    user.deposit(500n);

    expect(user.myBalance()).toBe(500n);
    expect(user.getLedger().totalShielded).toBe(500n);
  });

  it("rejects a deposit of zero or negative amount", () => {
    const user = new OnyxSimulator(freshSecretKey(7));
    vault.setDoc(ADULT_DOC);
    user.register();
    expect(() => user.deposit(0n)).toThrow(/must be positive/i);
  });

  it("rejects pay() when the receiver isn't age-verified", () => {
    const sender = new OnyxSimulator(freshSecretKey(8));
    vault.setDoc(ADULT_DOC);
    sender.register();
    sender.deposit(100n);

    const unverifiedReceiverAccount = new Uint8Array(32).fill(9);
    expect(() => sender.pay(unverifiedReceiverAccount, 10n)).toThrow(
      /receiver has not completed/i
    );
  });

  it("rejects pay() when the sender isn't age-verified (both sides must be verified)", () => {
    const unverifiedSender = new OnyxSimulator(freshSecretKey(10));

    const receiver = new OnyxSimulator(freshSecretKey(11));
    vault.setDoc(ADULT_DOC);
    const receiverAccount = receiver.register();

    expect(() => unverifiedSender.pay(receiverAccount, 10n)).toThrow(
      /sender has not completed/i
    );
  });

  it("moves funds from sender to receiver on a valid pay()", () => {
    const sender = new OnyxSimulator(freshSecretKey(12));
    vault.setDoc(ADULT_DOC);
    sender.register();
    sender.deposit(200n);

    const receiver = new OnyxSimulator(freshSecretKey(13));
    vault.setDoc(ADULT_DOC);
    const receiverAccount = receiver.register();

    sender.pay(receiverAccount, 75n);

    expect(sender.myBalance()).toBe(125n);
    expect(receiver.myBalance()).toBe(75n);
    // totalShielded is only touched by deposit(), so it stays put across pay()
    expect(sender.getLedger().totalShielded).toBe(200n);
  });

  it("rejects pay() beyond the sender's balance", () => {
    const sender = new OnyxSimulator(freshSecretKey(14));
    vault.setDoc(ADULT_DOC);
    sender.register();
    sender.deposit(10n);

    const receiver = new OnyxSimulator(freshSecretKey(15));
    vault.setDoc(ADULT_DOC);
    const receiverAccount = receiver.register();

    expect(() => sender.pay(receiverAccount, 11n)).toThrow(/insufficient shielded balance/i);
  });

  it("never writes the raw nullifier input (document number) anywhere ledger-visible", () => {
    const user = new OnyxSimulator(freshSecretKey(16));
    vault.setDoc(ADULT_DOC);
    user.register();

    const ledgerDump = JSON.stringify(
      Array.from(user.getLedger().ageNullifiers as any),
      (_key, value) => (value instanceof Uint8Array ? Buffer.from(value).toString("hex") : value)
    );
    expect(ledgerDump).not.toContain(ADULT_DOC.documentNumber);
  });
});
