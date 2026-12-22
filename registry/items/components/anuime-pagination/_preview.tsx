"use client";

import { useState } from "react";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimePagination } from "./anuime-pagination";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  const [page, setPage] = useState(2);
  const [far, setFar] = useState(12);
  return (
    <div className="grid justify-items-center gap-6">
      <AnuimePagination character={character} page={page} pageCount={5} onPageChange={setPage} />
      <AnuimePagination
        character={character}
        aria-label="Many pages"
        page={far}
        pageCount={24}
        onPageChange={setFar}
      />
    </div>
  );
}
