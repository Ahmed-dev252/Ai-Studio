
import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export const metadata: Metadata = {
  title: {
    default: "AI Studio",
    template: "%s | AI Studio",
  },
  description:
    "Your personal AI workspace for documents and images.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
   <html lang="en" data-scroll-behavior="smooth">

      <body  suppressHydrationWarning> {children}</body>
    </html>
  );
}
