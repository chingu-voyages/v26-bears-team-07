import React from "react";
import Link from "next/link";
import { MaestroBear } from "@/components/maestro-bear";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
      <MaestroBear size={76} />
      <p className="mt-5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#C98A2C]">
        Measure 404
      </p>
      <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1B1F2A]">
        Page Not Found in the Score
      </h1>
      <p className="mt-2 text-sm text-[#5B6272]">
        The conservatory studio or assignment you requested couldn&apos;t be located.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-xl bg-[#26418F] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1B2E66]"
      >
        Return to My Studio
      </Link>
    </div>
  );
}
