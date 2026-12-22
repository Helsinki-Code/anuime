"use client";

import { AnuimeWeakJoint } from "./anuime-weak-joint";

export function Preview() {
  return (
    <AnuimeWeakJoint
      label="Delivery details"
      fields={[
        {
          name: "name",
          label: "Name",
          defaultValue: "Asha Rao",
          autoComplete: "off",
          check: (value) => (value.trim() ? undefined : "Empty. Somebody has to sign for it."),
        },
        {
          name: "email",
          label: "Email",
          defaultValue: "asha@example",
          autoComplete: "off",
          check: (value) =>
            /^\S+@\S+\.\S{2,}$/u.test(value) ? undefined : "The end is missing. Try .com.",
        },
        {
          name: "pin",
          label: "PIN code",
          defaultValue: "56003",
          autoComplete: "off",
          inputMode: "numeric",
          check: (value) => (/^\d{6}$/u.test(value) ? undefined : "It needs 6 digits."),
        },
      ]}
    />
  );
}
