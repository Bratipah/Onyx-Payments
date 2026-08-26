// This file is part of example-battleship.
// Copyright (C) Midnight Foundation
// SPDX-License-Identifier: Apache-2.0

// The main purpose of this file is to hold network configurations. Add configs for new networks
// (such as Preprod) and modify the code in getConfig() to set `const network` appropriately
export type NetworkConfig = {
  networkId: string;
  indexer: string;
  indexerWS: string;
  node: string;
  nodeWS: string;
  proofServer: string;
  faucet: string;
};

// depends on docker config in compose.yml running
export const LOCAL_CONFIG: NetworkConfig = {
  networkId: 'undeployed',
  indexer: 'http://127.0.0.1:8088/api/v4/graphql',
  indexerWS: 'ws://127.0.0.1:8088/api/v4/graphql/ws',
  node: 'http://127.0.0.1:9944',
  nodeWS: 'ws://127.0.0.1:9944',
  proofServer: 'http://127.0.0.1:6300',
  faucet: '',
};

// Public Midnight Preview (testnet) network. Only the proof server runs
// locally (via `yarn proof:up`) — the node and indexer are Midnight's
// public Preview endpoints, so no local node/indexer container is needed.
//
// IMPORTANT: verify these URLs against Midnight's own "Environments and
// endpoints" reference (docs.midnight.network/relnotes/network) before
// relying on them — network endpoints for Preview have moved before
// (Preview only went live as the primary dev chain in Jan 2026, replacing
// testnet-02) and may move again.
export const PREVIEW_CONFIG: NetworkConfig = {
  networkId: 'testnet', // network id midnight-js expects for Preview
  indexer: 'https://indexer.preview.midnight.network/api/v1/graphql',
  indexerWS: 'wss://indexer.preview.midnight.network/api/v1/graphql/ws',
  node: 'https://rpc.preview.midnight.network',
  nodeWS: 'wss://rpc.preview.midnight.network',
  proofServer: 'http://127.0.0.1:6300', // local proof server, started via `yarn proof:up`
  faucet: 'https://midnight-tmnight-preview.nethermind.dev/',
};

export function getConfig(): NetworkConfig {
  const network = process.env['MIDNIGHT_NETWORK'] ?? 'local';
  switch (network) {
    case 'local':
      return LOCAL_CONFIG;
    case 'preview':
      return PREVIEW_CONFIG;
    default:
      throw new Error(
        `Unknown network: ${network}. Supported: 'local', 'preview'.`,
      );
  }
}
