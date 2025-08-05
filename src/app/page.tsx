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
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Setting up your account...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Dynamic demo
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Sign in or create your embedded wallet
          </p>
        </div>

        {/* Dynamic Widget */}
        <div className="flex justify-center">
          <DynamicWidget />
        </div>

        {/* Actions for unauthenticated users */}
        {!user && primaryWallet && (
          <div className="space-y-4">
            <div className="flex justify-center space-x-4">
              <button
                onClick={authenticateUser}
                disabled={isAuthenticating}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
              >
                {isAuthenticating ? "Authenticating..." : "Authenticate"}
              </button>
              <button
                onClick={signMessage}
                disabled={signingMessage}
                className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-4 py-2 rounded-md"
              >
                {signingMessage ? "Signing..." : "Sign Hello World"}
              </button>
            </div>

            {/* Display signature */}
            {signature && (
              <div className="mt-4 p-4 bg-gray-100 rounded-md">
                <h4 className="text-sm font-medium text-gray-900 mb-2">
                  Signature:
                </h4>
                <p className="text-xs font-mono break-all text-gray-700">
                  {signature}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Error Display */}
        {errorMessage && (
          <div className="rounded-md bg-red-50 p-4">
            <div className="flex">
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">
                  Authentication Error
                </h3>
                <div className="mt-2 text-sm text-red-700">
                  <p>{errorMessage}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
