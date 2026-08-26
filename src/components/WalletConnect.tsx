"use client";

import { useOnyx } from ".././app/OnyxContext";

function short(hex: string): string {
  return hex.length > 14 ? `${hex.slice(0, 8)}…${hex.slice(-6)}` : hex;
}

export function WalletConnect() {
  const { status, connection, error, connect, clearError } = useOnyx();

  if (connection) {
    return (
      <div className="flex items-center gap-2 rounded-full border border-line bg-ink2 px-4 py-2 font-mono text-xs">
        <span className="h-1.5 w-1.5 rounded-full bg-signal" />
        <span className="text-paper">{connection.name}</span>
        <span className="text-veil-light">·</span>
        <span className="text-veil-light">{connection.config.networkId}</span>
        <span className="text-veil-light">·</span>
        <span className="text-signal">{short(connection.shieldedAddress)}</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        onClick={connect}
        disabled={status === "connecting"}
        className="rounded-full bg-paper px-5 py-2 font-body text-sm font-medium text-ink transition hover:bg-signal disabled:opacity-60"
      >
        {status === "connecting" ? "Connecting…" : "Connect 1AM Wallet"}
      </button>
      {error && (
        <button
          onClick={clearError}
          className="max-w-xs text-right font-mono text-xs text-veil-light hover:text-paper"
        >
          {error.message} — dismiss
        </button>
      )}
    </div>
  );
}
