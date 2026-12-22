"use client";

import { AnuimeWishButton } from "./anuime-wish-button";

export function Preview() {
  return (
    <div className="grid w-full justify-items-center gap-6">
      <AnuimeWishButton>Make a wish</AnuimeWishButton>
      <AnuimeWishButton spent>Make a wish</AnuimeWishButton>
    </div>
  );
}
