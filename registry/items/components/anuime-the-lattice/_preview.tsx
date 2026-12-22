"use client";

import { useState } from "react";

import { AnuimeTheLattice } from "./anuime-the-lattice";

export function Preview() {
  const [accounts, setAccounts] = useState([
    { name: "Calendar", connected: true },
    { name: "Files", connected: true },
    { name: "Payments", connected: false },
    { name: "Chat", connected: true },
  ]);
  return (
    <AnuimeTheLattice
      label="Connected accounts"
      accounts={accounts}
      onConnectedChange={(name, connected) =>
        setAccounts((now) =>
          now.map((account) => (account.name === name ? { name, connected } : account)),
        )
      }
    />
  );
}
