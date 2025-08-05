"use client";

import { useState, useEffect, useCallback } from "react";
import {
  useDynamicContext,
  DynamicWidget,
  useIsLoggedIn,
  useUserWallets,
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
  const availableWallets = useUserWallets();
  const router = useRouter();

  // State management
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingMessage, setSigningMessage] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);
  
  // Wallet picker state
  const [selectedWallet, setSelectedWallet] = useState<any>(null);
  const [walletSignatures, setWalletSignatures] = useState<{[address: string]: {signature: string, walletName: string}}>({});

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

  // Sign message with selected wallet from picker
  const signWithSelectedWallet = async () => {
    if (!selectedWallet) {
      alert("Please select a wallet first.");
      return;
    }

    try {
      setSigningMessage(true);

      // Sign the message with the selected wallet
      const message = "hello world";
      const signedMessage = await selectedWallet.signMessage(message);

      if (signedMessage) {
        // Store the signature with wallet info
        setWalletSignatures(prev => ({
          ...prev,
          [selectedWallet.address]: {
            signature: signedMessage,
            walletName: selectedWallet.connector?.name || "Unknown"
          }
        }));
        
        console.log(`Message signed successfully with ${selectedWallet.connector?.name}:`, signedMessage);
      }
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
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-black to-green-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-transparent border-t-purple-400 border-r-green-400 mx-auto shadow-lg shadow-purple-500/25"></div>
          <p className="mt-6 text-green-300 text-lg font-medium">
            Loading your dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-green-900 relative overflow-hidden py-12 px-4 sm:px-6 lg:px-8">
      {/* Animated background particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -inset-10 opacity-20">
          <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-purple-400 rounded-full animate-pulse"></div>
          <div className="absolute top-3/4 right-1/4 w-1 h-1 bg-green-400 rounded-full animate-ping"></div>
          <div className="absolute top-1/3 right-1/3 w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse delay-1000"></div>
          <div className="absolute bottom-1/4 left-1/3 w-1 h-1 bg-pink-400 rounded-full animate-ping delay-500"></div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto relative z-10">
        {/* Header */}
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-green-500/20 rounded-2xl blur"></div>
          <div className="relative bg-black/80 backdrop-blur-sm border border-purple-500/30 rounded-2xl p-8 shadow-2xl shadow-purple-500/10">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-green-400 bg-clip-text text-transparent mb-2">
                  Dashboard
                </h1>
                <p className="text-green-300 text-lg">
                  Welcome back,{" "}
                  <span className="text-cyan-300 font-medium">
                    {user?.name ||
                      user?.email ||
                      dynamicUser?.email ||
                      "Solana User"}
                  </span>
                  !
                </p>
              </div>
              <div className="flex items-center space-x-4">
                <div className="p-1 rounded-xl bg-gradient-to-r from-purple-500 via-pink-500 to-green-500">
                  <div className="bg-black rounded-lg p-2">
                    <DynamicWidget />
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="relative px-6 py-3 bg-gradient-to-r from-red-600 to-pink-600 text-white font-medium rounded-lg shadow-lg shadow-red-500/25 hover:shadow-red-500/40 hover:scale-105 transition-all duration-300 border border-red-500/50 hover:border-red-400"
                >
                  <span className="relative z-10">Logout</span>
                  <div className="absolute inset-0 bg-gradient-to-r from-red-600/80 to-pink-600/80 rounded-lg blur opacity-75 hover:opacity-100 transition-opacity"></div>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic User Info */}
        {dynamicUser && (
          <div className="relative mb-8">
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 to-purple-500/20 rounded-xl blur"></div>
            <div className="relative bg-black/80 backdrop-blur-sm border border-cyan-500/30 rounded-xl p-6 shadow-lg shadow-cyan-500/10">
              <h2 className="text-xl font-bold text-cyan-300 mb-6 flex items-center">
                <span className="w-3 h-3 bg-cyan-400 rounded-full mr-3 animate-pulse"></span>
                User Profile
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div className="space-y-1">
                  <label className="text-green-400 font-medium">User ID:</label>
                  <p className="text-green-100 font-mono bg-black/30 rounded px-3 py-2 border border-green-500/20">
                    {dynamicUser.userId}
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="text-green-400 font-medium">Email:</label>
                  <p className="text-green-100 bg-black/30 rounded px-3 py-2 border border-green-500/20">
                    {dynamicUser.email || "N/A"}
                  </p>
                </div>
                {primaryWallet && (
                  <>
                    <div className="space-y-1">
                      <label className="text-purple-400 font-medium">
                        Connected Wallet:
                      </label>
                      <p className="text-purple-100 font-mono bg-black/30 rounded px-3 py-2 border border-purple-500/20 break-all">
                        {primaryWallet.address}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <label className="text-purple-400 font-medium">
                        Connector:
                      </label>
                      <p className="text-purple-100 bg-black/30 rounded px-3 py-2 border border-purple-500/20">
                        {primaryWallet.connector?.name || "Unknown"}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Wallet Actions */}
        {primaryWallet && (
          <div className="relative mb-8">
            <div className="absolute inset-0 bg-gradient-to-r from-green-500/20 to-cyan-500/20 rounded-xl blur"></div>
            <div className="relative bg-black/80 backdrop-blur-sm border border-green-500/30 rounded-xl p-6 shadow-lg shadow-green-500/10">
              <h2 className="text-xl font-bold text-green-300 mb-6 flex items-center">
                <span className="w-3 h-3 bg-green-400 rounded-full mr-3 animate-pulse"></span>
                Wallet Actions
              </h2>
              <div className="space-y-6">
                <div>
                  <button
                    onClick={signMessage}
                    disabled={signingMessage}
                    className="relative px-8 py-4 bg-gradient-to-r from-green-600 to-cyan-600 text-white font-medium rounded-lg shadow-lg shadow-green-500/25 hover:shadow-green-500/40 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 border border-green-500/50 hover:border-green-400"
                  >
                    <span className="relative z-10">
                      {signingMessage ? "Signing..." : "Sign 'hello world'"}
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-green-600/80 to-cyan-600/80 rounded-lg blur opacity-75 hover:opacity-100 transition-opacity"></div>
                  </button>
                </div>

                {signature && (
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-green-500/20 rounded-xl blur"></div>
                    <div className="relative bg-black/50 backdrop-blur-sm border border-green-500/30 rounded-xl p-6">
                      <h3 className="text-sm font-medium text-green-300 mb-4 flex items-center">
                        <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></span>
                        Message Signature:
                      </h3>
                      <div className="bg-black/60 rounded-lg p-4 border border-green-500/20">
                        <code className="text-xs break-all text-green-100 leading-relaxed font-mono">
                          {signature}
                        </code>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Wallet Picker & Message Signing */}
        {availableWallets.length > 0 && (
          <div className="relative mb-8">
            <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 rounded-xl blur"></div>
            <div className="relative bg-black/80 backdrop-blur-sm border border-yellow-500/30 rounded-xl p-6 shadow-lg shadow-yellow-500/10">
              <h2 className="text-xl font-bold text-yellow-300 mb-6 flex items-center">
                <span className="w-3 h-3 bg-yellow-400 rounded-full mr-3 animate-pulse"></span>
                Wallet Picker & Signing
              </h2>
              
              <div className="space-y-6">
                {/* Wallet Selection Grid */}
                <div>
                  <p className="text-sm text-yellow-200 mb-4">
                    Select a wallet to sign messages with:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {availableWallets.map((wallet, index) => (
                      <button
                        key={wallet.address || index}
                        onClick={() => setSelectedWallet(wallet)}
                        className={`relative p-4 rounded-lg border-2 transition-all duration-300 ${
                          selectedWallet?.address === wallet.address
                            ? 'border-yellow-400 bg-yellow-500/20 shadow-lg shadow-yellow-500/25'
                            : 'border-gray-600 bg-black/40 hover:border-yellow-500/50 hover:bg-yellow-500/10'
                        }`}
                      >
                        <div className="text-left">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-yellow-300">
                              {wallet.connector?.name || "Unknown"}
                            </p>
                            {selectedWallet?.address === wallet.address && (
                              <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
                            )}
                          </div>
                          <p className="text-sm font-mono text-gray-200 break-all">
                            {wallet.address.slice(0, 6)}...{wallet.address.slice(-4)}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            {wallet.chain || 'Unknown Chain'}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Selected Wallet Info & Sign Button */}
                {selectedWallet && (
                  <div className="space-y-4">
                    <div className="bg-black/60 rounded-lg p-4 border border-yellow-500/20">
                      <h3 className="text-sm font-medium text-yellow-300 mb-2">Selected Wallet:</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-400">Address:</span>
                          <p className="text-yellow-100 font-mono break-all">{selectedWallet.address}</p>
                        </div>
                        <div>
                          <span className="text-gray-400">Connector:</span>
                          <p className="text-yellow-100">{selectedWallet.connector?.name || "Unknown"}</p>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={signWithSelectedWallet}
                      disabled={signingMessage}
                      className="w-full relative px-8 py-4 bg-gradient-to-r from-yellow-600 to-orange-600 text-white font-bold rounded-lg shadow-lg shadow-yellow-500/25 hover:shadow-yellow-500/40 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 border border-yellow-500/50 hover:border-yellow-400"
                    >
                      <span className="relative z-10">
                        {signingMessage ? "Signing with Selected Wallet..." : "Sign 'hello world' with Selected Wallet"}
                      </span>
                      <div className="absolute inset-0 bg-gradient-to-r from-yellow-600/80 to-orange-600/80 rounded-lg blur opacity-75 hover:opacity-100 transition-opacity"></div>
                    </button>
                  </div>
                )}

                {/* Signatures Display */}
                {Object.keys(walletSignatures).length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-yellow-300 flex items-center">
                      <span className="w-3 h-3 bg-yellow-400 rounded-full mr-3 animate-pulse"></span>
                      Wallet Signatures
                    </h3>
                    <div className="space-y-3">
                      {Object.entries(walletSignatures).map(([address, data]) => (
                        <div key={address} className="bg-black/60 rounded-lg p-4 border border-yellow-500/20">
                          <div className="mb-2">
                            <span className="text-yellow-300 font-medium">{data.walletName}</span>
                            <span className="text-gray-400 text-sm ml-2">
                              ({address.slice(0, 6)}...{address.slice(-4)})
                            </span>
                          </div>
                          <div className="bg-black/40 rounded p-3 border border-yellow-500/10">
                            <code className="text-xs break-all text-yellow-100 leading-relaxed font-mono">
                              {data.signature}
                            </code>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
