export type OneAmNetwork = "preview" | "preprod" | "mainnet";

export interface OneAmConfig {
  networkId: string;
  indexerUri: string;
  indexerWsUri: string;
  proverServerUri: string;
  substrateNodeUri: string;
}

export interface WalletConnection {
  api: any; // the ConnectedAPI handed back by the wallet
  config: OneAmConfig;
  shieldedAddress: string;
  name: string;
  apiVersion: string;
}

// Wait for the wallet to inject itself (it can take a moment after page load).
function detectWallet(): Promise<any | null> {
  return new Promise((resolve) => {
    const w = (window as any).midnight?.["1am"];
    if (w) {
      resolve(w);
      return;
    }
    let attempts = 0;
    const interval = setInterval(() => {
      const ww = (window as any).midnight?.["1am"];
      if (ww) {
        clearInterval(interval);
        resolve(ww);
      } else if (++attempts > 50) {
        clearInterval(interval);
        resolve(null);
      }
    }, 100);
  });
}

export async function connectOneAm(
  network: OneAmNetwork = "preview"
): Promise<WalletConnection> {
  const wallet = await detectWallet();
  if (!wallet) {
    throw new Error(
      "1AM wallet not found. Install the 1AM extension (1am.xyz) and reload."
    );
  }
  const api = await wallet.connect(network);
  const config: OneAmConfig = await api.getConfiguration();
  const addresses = await api.getShieldedAddresses();
  const shieldedAddress: string =
    addresses.shieldedAddress ?? addresses.address ?? "(shielded)";
  return {
    api,
    config,
    shieldedAddress,
    name: wallet.name ?? "1AM",
    apiVersion: wallet.apiVersion ?? "4.0.0"
  };
}