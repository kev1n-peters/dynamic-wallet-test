import type { Metadata } from "next";
import "./globals.css";
import { TurnkeyProvider } from "@turnkey/sdk-react";
import "@turnkey/sdk-react/styles"; // Import Turnkey styles

export const metadata: Metadata = {
  title: "Turnkey App",
  description: "Embedded wallet with Turnkey",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Turnkey configuration
  const turnkeyConfig = {
    apiBaseUrl: process.env.NEXT_PUBLIC_BASE_URL || "https://api.turnkey.com",
    defaultOrganizationId: process.env.NEXT_PUBLIC_ORGANIZATION_ID!,
  };

  return (
    <html lang="en">
      <body>
        <TurnkeyProvider config={turnkeyConfig}>{children}</TurnkeyProvider>
      </body>
    </html>
  );
}
