"use client";

import { useState, useEffect, useCallback } from "react";
import {
  useDynamicContext,
  DynamicWidget,
  useIsLoggedIn,
} from "@dynamic-labs/sdk-react-core";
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

export default function Dashboard() {
  const {
    user: dynamicUser,
    handleLogOut,
    primaryWallet,
  } = useDynamicContext();
  const isAuthenticated = useIsLoggedIn();
  const router = useRouter();

  // State management
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingMessage, setSigningMessage] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);

  const loadUserData = useCallback(async () => {
    try {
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
  }, [router]);

  // Load user data on component mount and when Dynamic wallet changes
  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/");
      return;
    }
    loadUserData();
  }, [isAuthenticated, primaryWallet, router, loadUserData]);

  // Save Dynamic wallet to our database
  const saveWallet = async () => {
    if (!primaryWallet) {
      alert("No wallet connected. Please connect a wallet first.");
      return;
    }

    try {
      // Save to our database
      const response = await fetch("/api/wallets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          address: primaryWallet.address,
          chainId: 1, // Ethereum mainnet
          walletType: "EMBEDDED",
          label: `Dynamic Wallet (${
            primaryWallet.connector?.name || "Unknown"
          })`,
        }),
      });

      if (response.ok) {
        // Reload user data to show the new wallet
        await loadUserData();
        alert("Wallet saved successfully!");
      } else {
        const error = await response.json();
        alert("Failed to save wallet: " + error.error);
      }
    } catch (error) {
      console.error("Error saving wallet:", error);
      alert("Failed to save wallet: " + (error as Error).message);
    }
  };

  // Sign message function
  const signMessage = async () => {
    if (!primaryWallet) {
      alert("No wallet connected. Please connect a wallet first.");
      return;
    }

    try {
      setSigningMessage(true);
      setSignature(null); // Clear previous signature

      // Sign the message
      const message = "hello world";
      const signedMessage = await primaryWallet.signMessage(message);

      setSignature(signedMessage || "No signature returned");
      console.log("Message signed successfully:", signedMessage);
    } catch (error) {
      console.error("Error signing message:", error);
      alert("Failed to sign message: " + (error as Error).message);
    } finally {
      setSigningMessage(false);
    }
  };

  // Logout function
  const handleLogout = async () => {
    try {
      // Clear our application session
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      // Use Dynamic's logout
      await handleLogOut();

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
                Welcome back,{" "}
                {user?.name || user?.email || dynamicUser?.email || "User"}!
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <DynamicWidget />
              <button
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm"
              >
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic User Info */}
        {dynamicUser && (
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Dynamic User Info
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <strong>User ID:</strong> {dynamicUser.userId}
              </div>
              <div>
                <strong>Email:</strong> {dynamicUser.email || "N/A"}
              </div>
              {primaryWallet && (
                <>
                  <div>
                    <strong>Connected Wallet:</strong> {primaryWallet.address}
                  </div>
                  <div>
                    <strong>Connector:</strong>{" "}
                    {primaryWallet.connector?.name || "Unknown"}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Wallet Actions */}
        {primaryWallet && (
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">
              Wallet Actions
            </h2>
            <div className="space-y-4">
              <div>
                <button
                  onClick={signMessage}
                  disabled={signingMessage}
                  className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-4 py-2 rounded-md text-sm"
                >
                  {signingMessage ? "Signing..." : "Sign 'hello world'"}
                </button>
              </div>

              {signature && (
                <div className="mt-4">
                  <h3 className="text-sm font-medium text-gray-900 mb-2">
                    Signature:
                  </h3>
                  <div className="bg-gray-100 p-3 rounded-md">
                    <code className="text-xs break-all">{signature}</code>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Wallets Section */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-medium text-gray-900">
              Your Saved Wallets
            </h2>
            {primaryWallet && (
              <button
                onClick={saveWallet}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm"
              >
                Save Connected Wallet
              </button>
            )}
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
              No saved wallets found. Connect a wallet and save it!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
