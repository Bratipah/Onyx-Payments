"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { WalletClient } from "./WalletClient";
import { WalletConnection } from "./connector";
import { OnyxError, mapContractError } from "./errors";
import type { OneAmNetwork } from "./connector";

type Status =
  | "idle"
  | "connecting"
  | "connected"
  | "deploying"
  | "joining"
  | "ready"
  | "registering"
  | "depositing"
  | "paying";

interface OnyxState {
  status: Status;
  connection: WalletConnection | null;
  contractAddress: string | null;
  account: string | null; // hex-encoded account commitment, once known
  isRegistered: boolean;
  balance: bigint | null;
  error: OnyxError | null;
}

type Action =
  | { type: "CONNECTING" }
  | { type: "CONNECTED"; connection: WalletConnection }
  | { type: "DEPLOYING" }
  | { type: "JOINING" }
  | { type: "READY"; contractAddress: string }
  | { type: "REGISTERING" }
  | { type: "REGISTERED"; account: string }
  | { type: "DEPOSITING" }
  | { type: "PAYING" }
  | { type: "BALANCE"; balance: bigint }
  | { type: "IDLE_AFTER_ACTION" }
  | { type: "ERROR"; error: OnyxError };

const initialState: OnyxState = {
  status: "idle",
  connection: null,
  contractAddress: null,
  account: null,
  isRegistered: false,
  balance: null,
  error: null,
};

function reducer(state: OnyxState, action: Action): OnyxState {
  switch (action.type) {
    case "CONNECTING":
      return { ...state, status: "connecting", error: null };
    case "CONNECTED":
      return { ...state, status: "connected", connection: action.connection, error: null };
    case "DEPLOYING":
      return { ...state, status: "deploying", error: null };
    case "JOINING":
      return { ...state, status: "joining", error: null };
    case "READY":
      return { ...state, status: "ready", contractAddress: action.contractAddress, error: null };
    case "REGISTERING":
      return { ...state, status: "registering", error: null };
    case "REGISTERED":
      return { ...state, status: "ready", isRegistered: true, account: action.account, error: null };
    case "DEPOSITING":
      return { ...state, status: "depositing", error: null };
    case "PAYING":
      return { ...state, status: "paying", error: null };
    case "BALANCE":
      return { ...state, balance: action.balance };
    case "IDLE_AFTER_ACTION":
      return { ...state, status: state.contractAddress ? "ready" : "connected" };
    case "ERROR":
      return {
        ...state,
        status: state.contractAddress ? "ready" : state.connection ? "connected" : "idle",
        error: action.error,
      };
    default:
      return state;
  }
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

interface OnyxContextValue extends OnyxState {
  connect: () => Promise<void>;
  deployNew: () => Promise<void>;
  joinExisting: (contractAddress: string) => Promise<void>;
  register: () => Promise<void>;
  deposit: (amount: bigint) => Promise<void>;
  pay: (receiverAccountHex: string, amount: bigint) => Promise<void>;
  refreshBalance: () => Promise<void>;
  clearError: () => void;
}

const OnyxContext = createContext<OnyxContextValue | null>(null);

export function OnyxProvider({
  network = "preview",
  children,
}: {
  network?: OneAmNetwork;
  children: ReactNode;
}) {
  const [state, dispatch] = useReducer(reducer, initialState);
  // One WalletClient survives the whole session — reconnecting or
  // re-rendering never spins up a second wallet handshake or a second
  // in-memory private-state store.
  const clientRef = useRef<WalletClient | null>(null);
  const client = () => (clientRef.current ??= new WalletClient(network));

  const runAction = useCallback(
    async <T,>(before: Action, fn: () => Promise<T>, after: (result: T) => Action) => {
      dispatch(before);
      try {
        const result = await fn();
        dispatch(after(result));
      } catch (err) {
        dispatch({ type: "ERROR", error: mapContractError(err) });
      }
    },
    []
  );

  const connect = useCallback(
    () =>
      runAction(
        { type: "CONNECTING" },
        () => client().connect(),
        (connection) => ({ type: "CONNECTED", connection })
      ),
    [runAction]
  );

  const deployNew = useCallback(
    () =>
      runAction(
        { type: "DEPLOYING" },
        async () => {
          await client().deploy();
          return client().getContractAddress()!;
        },
        (contractAddress) => ({ type: "READY", contractAddress })
      ),
    [runAction]
  );

  const joinExisting = useCallback(
    (contractAddress: string) =>
      runAction(
        { type: "JOINING" },
        async () => {
          await client().join(contractAddress);
          return contractAddress;
        },
        (address) => ({ type: "READY", contractAddress: address })
      ),
    [runAction]
  );

  const register = useCallback(
    () =>
      runAction(
        { type: "REGISTERING" },
        () => client().registerAsVerifiedAccount(),
        (account) => ({ type: "REGISTERED", account: toHex(account) })
      ),
    [runAction]
  );

  const deposit = useCallback(
    (amount: bigint) =>
      runAction(
        { type: "DEPOSITING" },
        () => client().deposit(amount),
        () => ({ type: "IDLE_AFTER_ACTION" })
      ),
    [runAction]
  );

  const pay = useCallback(
    (receiverAccountHex: string, amount: bigint) =>
      runAction(
        { type: "PAYING" },
        () => {
          const bytes = new Uint8Array(
            receiverAccountHex.match(/.{1,2}/g)!.map((b) => parseInt(b, 16))
          );
          return client().pay(bytes, amount);
        },
        () => ({ type: "IDLE_AFTER_ACTION" })
      ),
    [runAction]
  );

  const refreshBalance = useCallback(async () => {
    try {
      const balance = await client().myBalance();
      dispatch({ type: "BALANCE", balance });
    } catch (err) {
      dispatch({ type: "ERROR", error: mapContractError(err) });
    }
  }, []);

  const clearError = useCallback(() => dispatch({ type: "IDLE_AFTER_ACTION" }), []);

  const value = useMemo<OnyxContextValue>(
    () => ({
      ...state,
      connect,
      deployNew,
      joinExisting,
      register,
      deposit,
      pay,
      refreshBalance,
      clearError,
    }),
    [state, connect, deployNew, joinExisting, register, deposit, pay, refreshBalance, clearError]
  );

  return <OnyxContext.Provider value={value}>{children}</OnyxContext.Provider>;
}

export function useOnyx(): OnyxContextValue {
  const ctx = useContext(OnyxContext);
  if (!ctx) throw new Error("useOnyx() must be called within <OnyxProvider>.");
  return ctx;
}
