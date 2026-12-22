"use client";

import { useState } from "react";

import { AnuimeWhatLeansOnThis } from "./anuime-what-leans-on-this";

export function Preview() {
  const [items, setItems] = useState([
    { id: "login", name: "Login" },
    { id: "customers", name: "Customers" },
    { id: "banner", name: "Old banner" },
    { id: "checkout", name: "Checkout", needs: ["login", "customers"] },
    { id: "email", name: "Weekly email", needs: ["customers"] },
    { id: "invoices", name: "Invoices", needs: ["checkout"] },
    { id: "report", name: "Sales report", needs: ["checkout", "email"] },
  ]);
  return (
    <AnuimeWhatLeansOnThis
      label="Parts of the shop"
      items={items}
      defaultSelected="customers"
      onRemove={(id) => setItems(items.filter((item) => item.id !== id))}
    />
  );
}
