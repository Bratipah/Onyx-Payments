# ◈ Onyx — Zero-Knowledge Defi Privacy Platform

> *The first truly private financial stack for content creators, built on Midnight Network.*

![Onyx](https://github.com/Bratipah/Onyx-Payments/blob/main/public/Screenshot%20from%202026-06-30%2004-56-12.png)

 Our core innovation is a private payment shielding system. It processes transactions in a way where the only public information is that a payment happened. All sensitive details;- the exact amount, who the receiver is, the timing, and any attached memo—are kept completely private and encrypted. The system generates a cryptographic proof that validates the transaction is legitimate, without exposing any of that private data.

This is powered by several key mechanisms:

 - Auto-Shielding: Payments received from external, transparent systems are automatically and instantly converted into our private, shielded pool of funds.

 - Address Rotation: For every new transaction or client interaction, the system generates a unique, one-time receiving address. This prevents anyone from linking multiple transactions together to build a pattern or profile of a user's activity.

 - Fiat Bridges: Users can seamlessly convert their private, shielded funds back into traditional currency (like dollars or euros) and withdraw to a standard bank account through our partner network, all while maintaining the privacy of the transaction's origin and details.

---

## 🛡️ What Onyx Solves

| Problem | Traditional Crypto | Onyx |
|---|---|---|
| Payment visibility | Fully transparent | ZK-shielded |
| Identity linking | Address clustering | One-time addresses |
| Banking discrimination | Still visible to processors | Mathematically hidden |
| Chargeback risk | 32% on platforms | Irreversible ZK proofs |
| Data leaks | Memo, amount visible | All private |

---

## 🏗️ Architecture

```
Payer ──→ One-Time Address (public)
              │
              ▼
      [Compact ZK Circuit]  ← localPaymentAmount() witness (private)
      receiveShieldedPayment  ← localCreatorSecretKey() witness (private)
              │               ← localPrivateMemo() witness (private)
              ▼
      Midnight Proof Server
              │
              ▼
      On-chain commitment hash ← ONLY THIS IS PUBLIC
      (proves payment happened,
       reveals NOTHING else)
```

```
┌──────────────────────────────────────┐
│ Alice's wallet                       │
│                                      │
│ 1. Discover shielded NIGHT coins     │
│ 2. Select coins covering amount+fee  │
│ 3. Create Zswap input(s)             │
└──────────────────┬───────────────────┘
                   │
                   ▼
┌──────────────────────────────────────┐
│ Compact circuit                      │
│                                      │
│ authorizeShieldedPayment(            │
│     bobApplicationAccount,           │
│     amount                           │
│ )                                    │
│                                      │
│ Checks:                              │
│ ✓ Alice registered                   │
│ ✓ Bob registered                     │
│ ✓ Alice != Bob                       │
└──────────────────┬───────────────────┘
                   │
                   ▼
┌──────────────────────────────────────┐
│ Zswap outputs                        │
│                                      │
│ Output 1:                            │
│     amount → Bob's shielded key      │
│                                      │
│ Output 2:                            │
│     change → Alice's shielded key    │
└──────────────────┬───────────────────┘
                   │
                   ▼
             ZK proof
                   │
                   ▼
           Midnight network
```

**Public information:** A payment happened.  
**Private information:** Amount, recipient, timing, memo — ALL shielded.

---

## 📦 Contract
- Sender and receiver identities are NEVER stored on-chain in the clear. Both parties are represented only by pseudonymous public commitments derived from a local secret key
- Payment amounts move between opaque account commitments not real-world addresses
- Age verification never touches a government ID on-chain. The ID is read by a witness  function that runs LOCALLY on the receiver's own device. The circuit only receives the witness's boolean output on (age >= 18) plus a one-time nullifier that is committed to the ledger
- A receiver can be marked "age-verified" exactly once per nullifier which stops the same underlying credential from being replayed to mint multiple fake verified identities while still not linking the nullifier back to a real name/document
- The contract deliberately does NOT implement KYC/AML, sanctions screening, tax reporting, or platform-specific compliance logic for age verification according to USC. 2257 Jurisdiction.




## 🔐 Privacy Guarantees

### Zero-Knowledge Proof Flow

```compact
// Witness functions — private data NEVER leaves user's machine
witness localCreatorSecretKey(): Bytes<32>;
witness localPaymentAmount(): Uint<64>;
witness localPrivateMemo(): Bytes<32>;
witness localPaymentNonce(): Bytes<32>;
```

Witnesses run locally. The ZK circuit uses them to generate a proof,
but the values themselves are never transmitted or stored on-chain.

### One-Time Addresses

```compact
circuit deriveOneTimeAddress(seed: Bytes<32>, counter: Field): Bytes<32> {
    return persistentHash<Vector<3, Bytes<32>>>([
        "onyx:receive-addr:" as Bytes<32>,
        seed,
        counter as Bytes<32>
    ]);
}
```

Each address uses a fresh `round_counter` value as entropy.  
Two addresses from the same creator are **cryptographically unlinkable**.

### Nullifier Protection

```compact
// Prevents double-spending without revealing which payment was spent
export ledger spent_nullifiers: Map<Bytes<32>, Boolean>;
```

---

## 🪙 Token Model (NIGHT & DUST)

| Token | Role in Onyx |
|---|---|
| **NIGHT** | Held by Onyx platform to generate DUST for transaction fees |
| **DUST** | Consumed for each ZK proof submission; renewable via NIGHT |

Creators never need to hold NIGHT directly.  
The platform self-funds transaction fees from its DUST holdings.

---

## 🔧 midnight-mcp Tools Used

| Tool | Usage in Onyx |
|---|---|
| `midnight-search-docs` | Find shielded token patterns |
| `midnight-search-compact` | Find MerkleTree, nullifier patterns |
| `midnight-analyze-contract` | Security audit of onyx_payment.compact |
| `midnight-compile-contract` | Generate ZK circuits + TypeScript APIs |
| `midnight-network-status` | Check indexer, proof server, node health |
| `midnight-get-balance` | Query NIGHT/DUST balances |
| `midnight-deploy-contract` | Deploy to testnet |
| `midnight-get-transaction` | Verify commitment insertion |

---

## 📋 Compact Contract Highlights

### Public Ledger State (on-chain)
```compact
export ledger payment_count: Counter;           // How many payments total
export ledger payment_commitments: MerkleTree<8>; // Opaque commitment hashes
export ledger spent_nullifiers: Map<Bytes<32>, Boolean>; // Anti-double-spend
export ledger creator_registry: Map<Bytes<32>, Boolean>; // Pseudonymous IDs
```

**Nothing else** goes on-chain. No amounts. No identities. No memos.

### Private Circuits
- `registerCreator()` — ZK-register without revealing identity
- `receiveShieldedPayment()` — Process payment, return commitment only
- `generateOneTimeAddress()` — Fresh unlinkable address per interaction
- `verifyPaymentForWithdrawal()` — Prove ownership for fiat off-ramp

## 

---

### Project Usecases
This type of shielded payment could be used for different usecases and later we will add features supporting this specific usecases
- Content creators sending funds in platforms that limit age restrictions like Dating sites
- B2C / C2B customers paying for good or services

### Installation

Clone the repository:

git clone https://github.com/Bratipah/Onyx-Payments

cd Onyx-Payments

Install dependencies:

npm install

Verify the installed version:

compact list

Contract Compilation

Move into the contract directory:

cd contract

Compile the contract using your configured Compact project tooling.

A typical workflow should look conceptually like:

npm run build

or:

compact compile

### Testing

The test suite should cover the following cases.

#### Registration
✓ User over 18 can register

✓ User under 18 is rejected

✓ Credential nullifier is stored

✓ Same credential cannot register twice

✓ Registered account is marked eligible
#### Deposits
✓ Registered user can initiate deposit

✓ Unregistered user is rejected

✓ Zero deposit is rejected

✓ Shielded output is created correctly
#### Payments
✓ Registered sender can pay registered receiver

✓ Unregistered sender is rejected

✓ Unregistered receiver is rejected

✓ Zero payment is rejected

✓ Self-payment is rejected

✓ Shielded output is created for receiver

✓ Change output is returned to sender

✓ Insufficient shielded value fails

✓ Double spend fails
#### Withdrawals
✓ Registered user can withdraw

✓ Zero withdrawal is rejected

✓ Unregistered user is rejected

✓ Shielded input is consumed

✓ Destination receives unshielded output

✓ Double withdrawal of the same coin fails

### Disclaimer

This project is intended for research, development, and testing.

It has not been audited and should not be used to secure real funds without:

Comprehensive testing
Toolchain compatibility verification
Security review
Independent audit
Production-grade credential verification
Secure wallet implementation


Built with ❤️
