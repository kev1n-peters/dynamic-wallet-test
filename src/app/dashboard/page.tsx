"use client";

import { useState, useEffect } from "react";
import { useTurnkey } from "@turnkey/sdk-react";
import { useRouter } from "next/navigation";

interface Wallet {
  id: string;
  address: string;
  chainId: number;
  walletType: string;
  label?: string;
  createdAt: string;
}

interface User {
  id: string;
  email?: string;
  name?: string;
  wallets: Wallet[];
}

interface TurnkeySession {
  organizationId: string;
  userId: string;
  credentialUuid?: string;
  sessionExpiry?: string;
  publicKey?: string;
}

export default function Dashboard() {
  const { turnkey, passkeyClient } = useTurnkey();
  const router = useRouter();

  // State management
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<TurnkeySession | null>(null);
  const [loading, setLoading] = useState(true);

  // Load user session and data on component mount
  useEffect(() => {
    loadUserData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadUserData = async () => {
    try {
      // Get Turnkey session - await the promise and handle undefined
      const turnkeySession = await turnkey?.getSession();
      setSession(turnkeySession || null);

      if (!turnkeySession) {
        router.push("/");
        return;
      }

      // Fetch user data from our backend API
      const response = await fetch("/api/wallets", {
        credentials: "include", // Include JWT cookie
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else if (response.status === 401) {
        // Not authenticated, redirect to login
        router.push("/");
      }
    } catch (error) {
      console.error("Error loading user data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Create a new wallet via our backend
  const createWallet = async () => {
    if (!session?.organizationId) {
      alert("No session found. Please log in again.");
      return;
    }

    try {
      // Get a new wallet address from Turnkey using passkeyClient
      const walletsResponse = await passkeyClient?.getWallets();
      if (!walletsResponse?.wallets || walletsResponse.wallets.length === 0) {
        alert("No Turnkey wallets found");
        return;
      }

      const wallet = walletsResponse.wallets[0];
      const accountsResponse = await passkeyClient?.getWalletAccounts({
        organizationId: session.organizationId,
        walletId: wallet.walletId,
      });

      if (
        !accountsResponse?.accounts ||
        accountsResponse.accounts.length === 0
      ) {
        alert("No accounts found");
        return;
      }

      const address = accountsResponse.accounts[0].address;

      // Save to our database
      const response = await fetch("/api/wallets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          address,
          chainId: 1, // Ethereum mainnet
          walletType: "EMBEDDED",
          label: "My Embedded Wallet",
        }),
      });

      if (response.ok) {
        // Reload user data to show the new wallet
        await loadUserData();
        alert("Wallet created successfully!");
      } else {
        const error = await response.json();
        alert("Failed to create wallet: " + error.error);
      }
    } catch (error) {
      console.error("Error creating wallet:", error);
      alert("Failed to create wallet: " + (error as Error).message);
    }
  };

  // Logout function
  const handleLogout = async () => {
    try {
      // Use Turnkey's official logout method
      await turnkey?.logout();

      // Clear our application session
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      // Redirect to login
      router.push("/");
    } catch (error) {
      console.error("Error during logout:", error);
      // Still redirect even if there's an error
      router.push("/");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white shadow rounded-lg p-6 mb-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-gray-600">
                Welcome back, {user?.name || user?.email || "User"}!
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Session Info */}
        {session && (
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Session Info
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <strong>Organization ID:</strong> {session.organizationId}
              </div>
              <div>
                <strong>User ID:</strong> {session.userId}
              </div>
            </div>
          </div>
        )}

        {/* Wallets Section */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-medium text-gray-900">Your Wallets</h2>
            <button
              onClick={createWallet}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm"
            >
              Create Wallet
            </button>
          </div>

          {user?.wallets && user.wallets.length > 0 ? (
            <div className="space-y-4">
              {user.wallets.map((wallet) => (
                <div key={wallet.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {wallet.label ||
                          `Wallet ${wallet.address.slice(0, 8)}...`}
                      </h3>
                      <p className="text-sm text-gray-600 font-mono">
                        {wallet.address}
                      </p>
                      <div className="flex space-x-4 mt-2 text-sm text-gray-500">
                        <span>Chain ID: {wallet.chainId}</span>
                        <span>Type: {wallet.walletType}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">
              No wallets found. Create your first wallet!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
