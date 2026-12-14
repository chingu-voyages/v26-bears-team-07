"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Music, ShieldCheck, X } from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { Avatar } from "./avatar";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  currentUser: SessionUser;
}

export function AuthModal({ open, onClose, currentUser }: AuthModalProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleDefault, setRoleDefault] = useState<"teacher" | "student">("student");
  const [instrument, setInstrument] = useState("Piano");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint =
        tab === "signin" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        tab === "signin"
          ? { email, password }
          : { name, email, password, roleDefault, instrument };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }
      onClose();
      router.refresh();
    } catch {
      setError("Network error during authentication.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      onClose();
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1F2A]/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#FDFBF7] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E6DFD3] bg-white px-6 py-4">
          <div>
            <h2
              id="auth-modal-title"
              className="font-serif text-xl font-semibold text-[#1B1F2A]"
            >
              Conservatory Account
            </h2>
            <p className="text-xs text-[#5B6272]">
              Use instant demo personas or sign in to a personal Postgres account.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#5B6272] hover:bg-[#F5F0E6] hover:text-[#1B1F2A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {/* Active Session Summary */}
          <div className="flex items-center justify-between rounded-xl border border-[#E6DFD3] bg-[#F5F0E6]/75 p-3">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar
                name={currentUser.name}
                color={currentUser.avatarColor}
                size="md"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#1B1F2A]">
                  {currentUser.name}
                </p>
                <p className="truncate text-xs text-[#5B6272]">
                  {currentUser.email} · {currentUser.instrument}
                </p>
              </div>
            </div>
            {!currentUser.isDemo && (
              <button
                type="button"
                onClick={handleLogout}
                disabled={loading}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD3] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#8C2D3B] hover:bg-[#8C2D3B]/5"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            )}
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 rounded-xl bg-[#EFE9DD] p-1">
            <button
              type="button"
              onClick={() => {
                setTab("signin");
                setError(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                tab === "signin"
                  ? "bg-white text-[#1B1F2A] shadow-xs"
                  : "text-[#5B6272] hover:text-[#1B1F2A]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("signup");
                setError(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                tab === "signup"
                  ? "bg-white text-[#1B1F2A] shadow-xs"
                  : "text-[#5B6272] hover:text-[#1B1F2A]"
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {tab === "signup" && (
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Nadia Boulanger"
                  className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2 text-sm text-[#1B1F2A]"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="clara@bearclass.edu"
                className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2 text-sm text-[#1B1F2A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2 text-sm text-[#1B1F2A]"
              />
            </div>

            {tab === "signup" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                    Primary Role
                  </label>
                  <select
                    value={roleDefault}
                    onChange={(e) =>
                      setRoleDefault(e.target.value as "teacher" | "student")
                    }
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-sm text-[#1B1F2A]"
                  >
                    <option value="student">Student</option>
                    <option value="teacher">Teacher</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#5B6272]">
                    Instrument
                  </label>
                  <input
                    type="text"
                    value={instrument}
                    onChange={(e) => setInstrument(e.target.value)}
                    placeholder="Violin, Piano..."
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-sm text-[#1B1F2A]"
                  />
                </div>
              </div>
            )}

            {tab === "signin" && (
              <p className="flex items-center gap-1.5 text-[11px] text-[#5B6272]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#245347]" />
                Demo credentials: <span className="font-mono">clara@bearclass.edu</span> or{" "}
                <span className="font-mono">marcus@bearclass.edu</span> /{" "}
                <span className="font-mono">conservatory2026</span>
              </p>
            )}

            {error && (
              <p className="rounded-lg bg-[#8C2D3B]/10 px-3 py-2 text-xs font-medium text-[#8C2D3B]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#26418F] py-2.5 text-sm font-semibold text-white transition hover:bg-[#1B2E66] disabled:opacity-60"
            >
              <Music className="h-4 w-4" />
              {loading
                ? "Please wait..."
                : tab === "signin"
                ? "Sign In to Studio"
                : "Create Conservatory Account"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
