'use client';

import { DynamicContextProvider } from "@dynamic-labs/sdk-react-core";
import { EthereumWalletConnectors } from "@dynamic-labs/ethereum";
import { SolanaWalletConnectors } from "@dynamic-labs/solana";

export default function Providers({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DynamicContextProvider
      theme="dark"
      settings={{
        environmentId:
          process.env.NEXT_PUBLIC_DYNAMIC_ENV_ID ||
          process.env.NEXT_PUBLIC_DYNAMIC_ENVIRONMENT_ID ||
          "",
        walletConnectors: [EthereumWalletConnectors, SolanaWalletConnectors],
      }}
    >
      {children}
    </DynamicContextProvider>
  );
}
