"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Auth, useTurnkey } from "@turnkey/sdk-react";

export default function Home() {
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { turnkey } = useTurnkey();

  const onAuthSuccess = async () => {
    setLoading(true);
    try {
      // Get the session from Turnkey after successful auth
      const session = await turnkey?.getSession();

      if (!session) {
        throw new Error("No session found after authentication");
      }

      // Create/sync user in your database
      const response = await fetch("/api/auth/sync-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          organizationId: session.organizationId,
          userId: session.userId,
          // Add any other session data you need
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to sync user");
      }

      // Redirect to dashboard after successful sync
      router.push("/dashboard");
    } catch (error) {
      console.error("Error in onAuthSuccess:", error);
      setErrorMessage(
        "Authentication succeeded but user sync failed: " +
          (error as Error).message
      );
    } finally {
      setLoading(false);
    }
  };

  const onError = (errorMessage: string) => {
    setErrorMessage(errorMessage);
    setLoading(false);
  };

  // Configuration for the Auth component
  const config = {
    authConfig: {
      emailEnabled: false,
      passkeyEnabled: true,
      phoneEnabled: false,
      appleEnabled: false,
      facebookEnabled: false,
      googleEnabled: false,
      walletEnabled: false,
    },
    configOrder: ["passkey"],
    onAuthSuccess,
    onError,
  };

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
            Welcome to Turnkey
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Sign in or create your embedded wallet
          </p>
        </div>

        {/* Turnkey Auth Component */}
        <Auth {...config} />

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
