"use client";

import {useRef, useState} from "react";
import { WalletConnection } from "./wallet/connector";
import { WalletClient } from "./wallet/WalletClient";


export function Navbar() {

  const [conn, setConn] = useState<WalletConnection | null>(null);
  const onChainClient = useRef <WalletClient | null>(null);
  const [useOnChain, setUseOnChain] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>, successMessage: string) => {
    try {
      await fn();
      console.log(successMessage);
    } catch (error) {
      console.error("Error:", error);
    }
  };

  const connectWallet = () =>
    run(async () => {
      const c = onChainClient.current ?? new WalletClient("preview");
      const connection = await c.connect();
      onChainClient.current = c;
      setConn(connection);
      setUseOnChain(true);
    }, "Connected to your 1AM wallet.");

  return (
    <nav className="sticky top-0 z-100 border-b border-border bg-void/80" style={{ backdropFilter: 'blur(20px)' }}>
      <div className="flex items-center justify-between px-10 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-night to-dust">
            <span className="text-sm font-bold text-white">◆</span>
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight">Onyx</span>
            <span className="text-m font-light text-text-secondary ml-2">Payments</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="text-sm text-text-secondary hover:text-text-primary transition-colors">
            Features
          </button>
          <button className="text-sm text-text-secondary hover:text-text-primary transition-colors">
            How it Works
          </button>
          <div className="h-6 w-px bg-border mx-1"></div>
          <button className="flex items-center gap-1.5 border border-border rounded-full bg-surface px-4 py-2 text-xs font-mono hover:border-border-glow transition-colors">
            <div className="h-1.5 w-1.5 rounded-full bg-dust pulse-dot"></div>
            <div>
            {conn ? (
              <span className="badge badge-live">
                {conn.name} &middot; v{conn.apiVersion} &middot; {conn.config.networkId}
              </span>
            ) : (
              <button className="primary" onClick={connectWallet} >
                Connect Wallet
              </button>
            )}
          </div>
          </button>
        </div>
      </div>
    </nav>
  )
}
