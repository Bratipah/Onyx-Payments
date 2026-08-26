"use client";

import { useState } from "react";
import { useOnyx } from ".././app/OnyxContext";
import { VeilBar } from "./VeilBar";

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-ink2 p-6">
      <h3 className="mb-4 font-display text-lg italic text-paper">{title}</h3>
      {children}
    </div>
  );
}

function Button({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="rounded-full bg-signal px-4 py-2 text-sm font-medium text-ink transition hover:bg-paper disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export function DashboardPanels() {
  const {
    status,
    connection,
    contractAddress,
    account,
    isRegistered,
    balance,
    error,
    deployNew,
    joinExisting,
    register,
    deposit,
    pay,
    refreshBalance,
  } = useOnyx();

  const [joinAddress, setJoinAddress] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [payTo, setPayTo] = useState("");
  const [payAmount, setPayAmount] = useState("");

  const busy = ["connecting", "deploying", "joining", "registering", "depositing", "paying"].includes(
    status
  );

  if (!connection) {
    return (
      <Panel title="Connect a wallet to begin">
        <p className="text-sm text-veil-light">
          Every action below — registering, depositing, paying — is a real transaction proved by
          your 1AM wallet's ProofStation. Connect it from the top right to start.
        </p>
      </Panel>
    );
  }

  if (!contractAddress) {
    return (
      <Panel title="Deploy or join the Onyx contract">
        <div className="flex flex-col gap-4">
          <div>
            <Button onClick={deployNew} disabled={busy}>
              {status === "deploying" ? "Deploying…" : "Deploy a new instance"}
            </Button>
            <p className="mt-2 text-xs text-veil-light">
              Only the first person testing against a given network needs this. Everyone after
              that should join the address it returns.
            </p>
          </div>
          <div className="rule pt-4">
            <label className="mb-2 block text-xs uppercase tracking-wider text-veil-light">
              Or join an existing contract
            </label>
            <div className="flex gap-2">
              <input
                value={joinAddress}
                onChange={(e) => setJoinAddress(e.target.value)}
                placeholder="0x…"
                className="flex-1 rounded border border-line bg-ink px-3 py-2 font-mono text-sm text-paper outline-none focus:border-signal"
              />
              <Button onClick={() => joinExisting(joinAddress)} disabled={busy || !joinAddress}>
                {status === "joining" ? "Joining…" : "Join"}
              </Button>
            </div>
          </div>
        </div>
      </Panel>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Panel title="Age verification">
        <VeilBar
          hidden="DOB 04/12/1988 · ID 88X-4471-902"
          revealed={isRegistered ? "18+ VERIFIED ✓" : "not yet verified"}
          className={isRegistered ? "" : "opacity-60"}
        />
        {account && (
          <p className="mt-3 break-all font-mono text-xs text-veil-light">account {account}</p>
        )}
        {!isRegistered && (
          <div className="mt-4">
            <Button onClick={register} disabled={busy}>
              {status === "registering" ? "Proving age…" : "Register with government ID"}
            </Button>
            <p className="mt-2 text-xs text-veil-light">
              Reads the ID document already stored on this device. Nothing about it — not the
              date of birth, not the document number — leaves your machine.
            </p>
          </div>
        )}
      </Panel>

      <Panel title="Shielded balance">
        <p className="font-mono text-2xl text-signal">
          {balance === null ? "—" : balance.toString()}{" "}
          <span className="text-sm text-veil-light">units</span>
        </p>
        <button onClick={refreshBalance} className="mt-2 text-xs text-veil-light hover:text-paper">
          refresh
        </button>
        <div className="rule my-4" />
        <label className="mb-2 block text-xs uppercase tracking-wider text-veil-light">
          Deposit
        </label>
        <div className="flex gap-2">
          <input
            value={depositAmount}
            onChange={(e) => setDepositAmount(e.target.value)}
            placeholder="amount"
            inputMode="numeric"
            className="flex-1 rounded border border-line bg-ink px-3 py-2 font-mono text-sm text-paper outline-none focus:border-signal"
          />
          <Button
            onClick={() => deposit(BigInt(depositAmount || "0"))}
            disabled={busy || !isRegistered || !depositAmount}
          >
            {status === "depositing" ? "Depositing…" : "Deposit"}
          </Button>
        </div>
        {!isRegistered && (
          <p className="mt-2 text-xs text-veil-light">Register first — deposits require it.</p>
        )}
      </Panel>

      <Panel title="Pay a verified account">
        <label className="mb-2 block text-xs uppercase tracking-wider text-veil-light">
          Recipient account (hex)
        </label>
        <input
          value={payTo}
          onChange={(e) => setPayTo(e.target.value)}
          placeholder="64 hex characters"
          className="mb-3 w-full rounded border border-line bg-ink px-3 py-2 font-mono text-sm text-paper outline-none focus:border-signal"
        />
        <div className="flex gap-2">
          <input
            value={payAmount}
            onChange={(e) => setPayAmount(e.target.value)}
            placeholder="amount"
            inputMode="numeric"
            className="flex-1 rounded border border-line bg-ink px-3 py-2 font-mono text-sm text-paper outline-none focus:border-signal"
          />
          <Button
            onClick={() => pay(payTo, BigInt(payAmount || "0"))}
            disabled={busy || !isRegistered || !payTo || !payAmount}
          >
            {status === "paying" ? "Paying…" : "Pay"}
          </Button>
        </div>
        <p className="mt-2 text-xs text-veil-light">
          Both sides must be 18+ verified — the contract checks the recipient's status and yours
          before moving anything.
        </p>
      </Panel>

      {error && (
        <div className="md:col-span-2 rounded-lg border border-seal/40 bg-seal/10 p-4 text-sm text-seal">
          {error.message}
        </div>
      )}
    </div>
  );
}
