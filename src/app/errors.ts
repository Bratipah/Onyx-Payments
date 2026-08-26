// Typed errors for the Onyx dApp. Compact `assert(...)` failures and wallet/
// SDK errors all arrive as plain `Error` objects with a message string —
// mapContractError() turns them into one of these so the UI can branch on
// `.code` instead of pattern-matching strings itself.

export class OnyxError extends Error {
  constructor(message: string, readonly code: string, readonly cause?: unknown) {
    super(message);
    this.name = "OnyxError";
  }
}

export class WalletNotFoundError extends OnyxError {
  constructor() {
    super(
      "1AM wallet not found. Install the 1AM extension (1am.xyz) and reload.",
      "WALLET_NOT_FOUND"
    );
  }
}

export class WalletConnectionError extends OnyxError {
  constructor(cause?: unknown) {
    super(
      "Could not connect to the 1AM wallet. Approve the connection request in the extension and try again.",
      "WALLET_CONNECTION_FAILED",
      cause
    );
  }
}

export class ContractNotReadyError extends OnyxError {
  constructor() {
    super("No contract deployed or joined yet.", "CONTRACT_NOT_READY");
  }
}

export class UnderageError extends OnyxError {
  constructor() {
    super(
      "Age verification failed — you must be 18 or older to use Onyx.",
      "UNDERAGE"
    );
  }
}

export class AlreadyRegisteredError extends OnyxError {
  constructor() {
    super(
      "This ID credential has already been used to register an account.",
      "ALREADY_REGISTERED"
    );
  }
}

export class NotAgeVerifiedError extends OnyxError {
  constructor(who: "sender" | "receiver" | "account" = "account") {
    super(
      `This ${who} hasn't completed 18+ verification yet. Register before sending or receiving.`,
      "NOT_AGE_VERIFIED"
    );
  }
}

export class InsufficientBalanceError extends OnyxError {
  constructor() {
    super("Insufficient shielded balance for this payment.", "INSUFFICIENT_BALANCE");
  }
}

export class InvalidAmountError extends OnyxError {
  constructor() {
    super("Amount must be greater than zero.", "INVALID_AMOUNT");
  }
}

export class ProvingFailedError extends OnyxError {
  constructor(cause?: unknown) {
    super(
      "Proof generation failed. Check the 1AM ProofStation connection and try again.",
      "PROVING_FAILED",
      cause
    );
  }
}

export class SubmissionFailedError extends OnyxError {
  constructor(cause?: unknown) {
    super(
      "The transaction was rejected by the network. It may have been outbid, or your wallet balance changed underneath it — refresh and retry.",
      "SUBMISSION_FAILED",
      cause
    );
  }
}

export class SdkNotInstalledError extends OnyxError {
  constructor(pkg: string) {
    super(
      `Missing package "${pkg}". Install the Midnight SDK packages and host the compiled contract keys (see README, "Going on-chain").`,
      "SDK_NOT_INSTALLED"
    );
  }
}

// Maps a raw error (a Compact `assert(...)` failure message, or an
// SDK/wallet-thrown error) onto one of the typed errors above.
export function mapContractError(err: unknown): OnyxError {
  if (err instanceof OnyxError) return err;
  const message = err instanceof Error ? err.message : String(err);

  if (/must be 18 or older/i.test(message)) return new UnderageError();
  if (/already been used to register/i.test(message)) return new AlreadyRegisteredError();
  if (/receiver has not completed/i.test(message)) return new NotAgeVerifiedError("receiver");
  if (/sender has not completed/i.test(message)) return new NotAgeVerifiedError("sender");
  if (/must complete 18\+ verification/i.test(message)) return new NotAgeVerifiedError();
  if (/insufficient shielded balance/i.test(message)) return new InsufficientBalanceError();
  if (/no shielded balance/i.test(message)) return new InsufficientBalanceError();
  if (/amount must be positive/i.test(message)) return new InvalidAmountError();
  if (/1AM wallet not found/i.test(message)) return new WalletNotFoundError();
  if (/deploy.*first|join.*first|no contract/i.test(message)) return new ContractNotReadyError();
  if (/proof/i.test(message) && /fail/i.test(message)) return new ProvingFailedError(err);
  if (/reject|submit|balance.*transaction/i.test(message)) return new SubmissionFailedError(err);
  if (/missing package|not installed|Going on-chain/i.test(message)) {
    const match = message.match(/"([^"]+)"/);
    return new SdkNotInstalledError(match?.[1] ?? "midnight-js");
  }

  return new OnyxError(message, "UNKNOWN", err);
}
