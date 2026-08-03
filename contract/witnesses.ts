// This file is part of example-battleship.
// Copyright (C) Midnight Foundation
// SPDX-License-Identifier: Apache-2.0
// Licensed under the Apache License, Version 2.0 (the "License");
// You may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

// The main purpose of this file is to hold all of the code relevant to private state.
// It is good practice to isolate this data so that you can start to think of private state
// in a different context for your DApp

/** Read the government-issued ID document the user has previously stored
 * on their own device (e.g. via a secure document vault / OS keychain, scanned once during onboarding) and returns:
 *   [isOver18, nullifier]
 *
 * isOver18   — computed locally from the document's date of birth field.
 *              Never leaves the device as a raw DOB.
 * 
 * nullifier  — persistentHash of documentNumber + APP_SALT that when re-verifying with the same physical document it will always produces the same
 *              on-chain nullifier to stopping Sybil-style re-registration without the nullifier revealing the document number itself.
 */



import { webcrypto } from 'crypto';
import { sha256 } from "@noble/hashes/sha2.js";




export function localSecretKey(): Uint8Array {
  const stored = secureStorage.get("midnight_account_sk");
  if (stored) return stored;
  const fresh = webcrypto.getRandomValues(new Uint8Array(32));
  secureStorage.set("midnight_account_sk", fresh);
  return fresh;
}



export function governmentIdAgeProof(): [boolean, Uint8Array] {
  const doc = localIdVault.getStoredGovernmentId(); // never sent anywhere
  if (!doc) {
    throw new Error(
      "No government ID on file locally. Complete on-device ID verification first."
    );
  }



  const age = computeAgeFromDob(doc.dateOfBirth);
  const isOver18 = age >= 18;

  const APP_SALT = "midnight-shielded-payments-v1"; // fixed, public constant
  const nullifier = sha256(
    new TextEncoder().encode(doc.documentNumber + APP_SALT)
  );

  // Zero out the raw DOB/document data from memory as soon as we're done.
  doc.dateOfBirth = "";
  doc.documentNumber = "";

  return [isOver18, nullifier];
}


function computeAgeFromDob(dobIso: string): number {
  const dob = new Date(dobIso);
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const hasHadBirthdayThisYear =
    now.getMonth() > dob.getMonth() ||
    (now.getMonth() === dob.getMonth() && now.getDate() >= dob.getDate());
  if (!hasHadBirthdayThisYear) age -= 1;
  return age;
}



// Placeholders for your actual secure-storage integration

declare const secureStorage: {
  get(key: string): Uint8Array | null;
  set(key: string, value: Uint8Array): void;
};

declare const localIdVault: {
  getStoredGovernmentId(): { dateOfBirth: string; documentNumber: string } | null;
};
