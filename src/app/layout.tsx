import type { Metadata } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: "Five Offers — talk the price down in five messages",
  description:
    "A daily negotiation game. One item, one shopkeeper, five messages. Everyone gets the same challenge — how much of the discount can you capture?",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-foreground"
        >
          Skip to content
        </a>
        <header className="border-b border-border">
          <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
            <Link href="/" className="font-display text-xl font-semibold tracking-tight">
              Five Offers
            </Link>
            <nav className="flex items-center gap-5 text-sm text-foreground-muted" aria-label="Primary">
              <Link href="/how-to-play" className="hover:text-foreground">
                How to play
              </Link>
              <Link
                href="/play"
                className="rounded-full bg-accent px-4 py-1.5 font-medium text-accent-foreground transition-colors hover:bg-accent-strong"
              >
                Play
              </Link>
            </nav>
          </div>
        </header>
        <main id="main" className="flex flex-1 flex-col">
          {children}
        </main>
        <footer className="border-t border-border py-6 text-center text-xs text-foreground-muted">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-2 px-5 sm:flex-row sm:justify-between">
            <span>Five Offers is a game, for entertainment only.</span>
            <div className="flex gap-4">
              <Link href="/privacy" className="hover:text-foreground">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-foreground">
                Terms
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
