"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, KeyRound } from "lucide-react";
import type { BannerTheme } from "@/db/schema";
import { ClassBannerArtwork } from "./class-banner-artwork";

interface JoinCodeClientProps {
  classData: {
    id: string;
    name: string;
    section: string;
    subject: string;
    room: string;
    description: string;
    inviteCode: string;
    bannerTheme: BannerTheme;
    ownerName: string;
  };
  alreadyEnrolled: boolean;
  userName: string;
}

export function JoinCodeClient({
  classData,
  alreadyEnrolled,
  userName,
}: JoinCodeClientProps) {
  const router = useRouter();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAccept = async () => {
    setJoining(true);
    setError(null);
    try {
      const res = await fetch("/api/classes/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: classData.inviteCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to join class.");
        return;
      }
      router.push(`/classes/${classData.id}`);
      router.refresh();
    } catch {
      setError("Network error while joining class.");
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl py-8">
      <div className="overflow-hidden rounded-3xl border border-[#E6DFD3] bg-white shadow-sm">
        <div className="relative h-44 p-6 text-white">
          <ClassBannerArtwork theme={classData.bannerTheme} />
          <div className="relative flex h-full flex-col justify-between">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              <KeyRound className="h-3.5 w-3.5" />
              Studio Invitation · {classData.inviteCode}
            </span>
            <div>
              <h1 className="font-serif text-3xl font-semibold">
                {classData.name}
              </h1>
              <p className="text-xs text-white/85">
                {[classData.subject, classData.section, classData.room]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-6">
          <p className="text-sm leading-relaxed text-[#5B6272]">
            {classData.description ||
              `Taught by ${classData.ownerName}. Join this conservatory studio to access classwork, tempo benchmarks, and instructor feedback.`}
          </p>

          <div className="rounded-xl border border-[#EFE9DD] bg-[#FAF6EE] px-4 py-3 text-xs text-[#5B6272]">
            Enrolling as <strong className="text-[#1B1F2A]">{userName}</strong>{" "}
            · Instructor:{" "}
            <strong className="text-[#1B1F2A]">{classData.ownerName}</strong>
          </div>

          {error && (
            <p className="rounded-lg bg-[#8C2D3B]/10 px-3 py-2 text-xs text-[#8C2D3B]">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="text-xs font-semibold text-[#5B6272] hover:text-[#1B1F2A]"
            >
              Back to Dashboard
            </Link>

            {alreadyEnrolled ? (
              <Link
                href={`/classes/${classData.id}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#245347] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1B3E35]"
              >
                <CheckCircle2 className="h-4 w-4" />
                Already Enrolled — Enter Class
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleAccept}
                disabled={joining}
                className="inline-flex items-center gap-2 rounded-xl bg-[#26418F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1B2E66] disabled:opacity-60"
              >
                {joining ? "Enrolling..." : "Accept Invitation & Join Class"}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
