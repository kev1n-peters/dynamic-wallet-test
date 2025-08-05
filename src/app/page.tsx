"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  DynamicWidget,
  useDynamicContext,
  useIsLoggedIn,
  getAuthToken,
  useUserWallets,
  useAuthenticateConnectedUser,
} from "@dynamic-labs/sdk-react-core";

export default function Home() {
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [signingMessage, setSigningMessage] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);
  const router = useRouter();
  const { user, primaryWallet } = useDynamicContext();
  const isAuthenticated = useIsLoggedIn();
  const { authenticateUser, isAuthenticating } = useAuthenticateConnectedUser();

  console.log(`isAuthenticated: ${isAuthenticated}`);

  const wallets = useUserWallets();
  console.log("User wallets:", wallets);

  // Sign message function
  const signMessage = async () => {
    if (!primaryWallet) {
      alert("No wallet connected. Please connect a wallet first.");
      return;
    }

    try {
      setSigningMessage(true);
      setSignature(null); // Clear previous signature
      setErrorMessage(""); // Clear any errors

      // Sign the message
      const message = "hello world";
      const signedMessage = await primaryWallet.signMessage(message);

      setSignature(signedMessage || "No signature returned");
      console.log("Message signed successfully:", signedMessage);
    } catch (error) {
      console.error("Error signing message:", error);
      setErrorMessage("Failed to sign message: " + (error as Error).message);
    } finally {
      setSigningMessage(false);
    }
  };

  useEffect(() => {
    const syncUser = async () => {
      if (isAuthenticated && user) {
        setLoading(true);
        try {
          // Get Dynamic's auth token
          const authToken = getAuthToken();

          if (!authToken) {
            throw new Error("Failed to get authentication token from Dynamic");
          }

          // Sync user with your database
          const response = await fetch("/api/auth/sync-user", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${authToken}`,
            },
            credentials: "include",
            body: JSON.stringify({
              userId: user.userId,
              email: user.email,
              // Add any other user data you need
            }),
          });

          if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || "Failed to sync user");
          }

          // Redirect to dashboard after successful sync
          router.push("/dashboard");
        } catch (error) {
          console.error("Error syncing user:", error);
          setErrorMessage(
            "Authentication succeeded but user sync failed: " +
              (error as Error).message
          );
        } finally {
          setLoading(false);
        }
      }
    };

    syncUser();
  }, [isAuthenticated, user, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-black to-green-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-transparent border-t-purple-400 border-r-green-400 mx-auto shadow-lg shadow-purple-500/25"></div>
          <p className="mt-6 text-green-300 text-lg font-medium">
            Setting up your account...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-black to-green-900 relative overflow-hidden">
      {/* Animated background particles */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -inset-10 opacity-30">
          <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-purple-400 rounded-full animate-pulse"></div>
          <div className="absolute top-3/4 right-1/4 w-1 h-1 bg-green-400 rounded-full animate-ping"></div>
          <div className="absolute top-1/3 right-1/3 w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse delay-1000"></div>
        </div>
      </div>

      <div className="max-w-md w-full space-y-8 relative z-10">
        <div className="text-center">
          <h2 className="mt-6 text-4xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-green-400 bg-clip-text text-transparent">
            Dynamic Wallet Demo
          </h2>
        </div>

        {/* Dynamic Widget Container */}
        <div className="flex justify-center">
          <div className="p-1 rounded-xl bg-gradient-to-r from-purple-500 via-pink-500 to-green-500 shadow-lg shadow-purple-500/25">
            <div className="bg-black rounded-lg p-4">
              <DynamicWidget />
            </div>
          </div>
        </div>

        {/* Actions for unauthenticated users */}
        {!user && primaryWallet && (
          <div className="space-y-6">
            <div className="flex justify-center space-x-4">
              <button
                onClick={authenticateUser}
                disabled={isAuthenticating}
                className="relative px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-medium rounded-lg shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 border border-purple-500/50 hover:border-purple-400"
              >
                <span className="relative z-10">
                  {isAuthenticating ? "Authenticating..." : "Authenticate"}
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-purple-600/80 to-pink-600/80 rounded-lg blur opacity-75 group-hover:opacity-100 transition-opacity"></div>
              </button>
              <button
                onClick={signMessage}
                disabled={signingMessage}
                className="relative px-6 py-3 bg-gradient-to-r from-green-600 to-cyan-600 text-white font-medium rounded-lg shadow-lg shadow-green-500/25 hover:shadow-green-500/40 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 border border-green-500/50 hover:border-green-400"
              >
                <span className="relative z-10">
                  {signingMessage ? "Signing..." : "Sign Hello World"}
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-green-600/80 to-cyan-600/80 rounded-lg blur opacity-75 group-hover:opacity-100 transition-opacity"></div>
              </button>
            </div>

            {/* Display signature */}
            {signature && (
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-green-500/20 rounded-xl blur"></div>
                <div className="relative bg-black/80 backdrop-blur-sm border border-green-500/30 rounded-xl p-6 shadow-lg shadow-green-500/10">
                  <h4 className="text-sm font-medium text-green-300 mb-3 flex items-center">
                    <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></span>
                    Signature:
                  </h4>
                  <div className="bg-black/50 rounded-lg p-4 border border-green-500/20">
                    <p className="text-xs font-mono break-all text-green-100 leading-relaxed">
                      {signature}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Error Display */}
        {errorMessage && (
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-red-500/20 to-pink-500/20 rounded-xl blur"></div>
            <div className="relative bg-black/80 backdrop-blur-sm border border-red-500/30 rounded-xl p-6 shadow-lg shadow-red-500/10">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <div className="w-3 h-3 bg-red-400 rounded-full animate-pulse"></div>
                </div>
                <div className="ml-4">
                  <h3 className="text-sm font-medium text-red-300">
                    Authentication Error
                  </h3>
                  <div className="mt-2 text-sm text-red-100">
                    <p>{errorMessage}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
