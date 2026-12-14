import type { Metadata } from "next";
import { DM_Sans, JetBrains_Mono, Newsreader } from "next/font/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { MetronomeProvider } from "@/components/metronome-context";
import { TopNav } from "@/components/top-nav";
import { MetronomeDock } from "@/components/metronome-dock";

export const dynamic = "force-dynamic";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "Bear Class — Conservatory Music Classroom & Practice Studio",
  description:
    "A warm music conservatory classroom hub with repertoire assignments, live Web Audio metronome, practice logs, student submissions, and teacher speed-grading.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#FDFBF7] text-[#1B1F2A] antialiased">
        <MetronomeProvider>
          <TopNav user={user} />
          <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:pt-8">
            {children}
          </main>
          <MetronomeDock />
        </MetronomeProvider>
      </body>
    </html>
  );
}
