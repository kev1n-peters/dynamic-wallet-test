"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  DynamicWidget,
  useDynamicContext,
  useIsLoggedIn,
  getAuthToken,
  useUserWallets,
} from "@dynamic-labs/sdk-react-core";

export default function Home() {
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { user } = useDynamicContext();
  const isAuthenticated = useIsLoggedIn();

  console.log(`isAuthenticated: ${isAuthenticated}`);

  const wallets = useUserWallets();
  console.log("User wallets:", wallets);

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
            Welcome to Dynamic NextJS App
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Sign in or create your embedded wallet
          </p>
        </div>

        {/* Dynamic Widget */}
        <div className="flex justify-center">
          <DynamicWidget />
        </div>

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
