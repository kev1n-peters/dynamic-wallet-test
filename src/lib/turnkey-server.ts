import { Turnkey } from "@turnkey/sdk-server";

// Server-side Turnkey client using API keys
export const turnkeyServer = new Turnkey({
  apiBaseUrl: process.env.NEXT_PUBLIC_BASE_URL || "https://api.turnkey.com",
  apiPublicKey: process.env.TURNKEY_API_PUBLIC_KEY!,
  apiPrivateKey: process.env.TURNKEY_API_PRIVATE_KEY!,
  defaultOrganizationId: process.env.NEXT_PUBLIC_ORGANIZATION_ID!,
});

// Helper function to create a sub-organization for a new user
export async function createUserSubOrganization(userEmail: string) {
  try {
    const subOrgResponse = await turnkeyServer
      .apiClient()
      .createSubOrganization({
        subOrganizationName: `User: ${userEmail}`,
        rootQuorumThreshold: 1,
        rootUsers: [
          {
            userName: userEmail,
            apiKeys: [],
            authenticators: [], // Will be populated by passkey registration
            oauthProviders: [], // Required property - empty array for no OAuth providers
          },
        ],
        wallet: {
          walletName: "Default Wallet",
          accounts: [
            {
              curve: "CURVE_SECP256K1",
              pathFormat: "PATH_FORMAT_BIP32",
              path: "m/44'/60'/0'/0/0",
              addressFormat: "ADDRESS_FORMAT_ETHEREUM",
            },
          ],
        },
      });

    return {
      subOrganizationId: subOrgResponse.subOrganizationId,
      walletId: subOrgResponse.wallet?.walletId,
      address: subOrgResponse.wallet?.addresses?.[0],
    };
  } catch (error) {
    console.error("Error creating sub-organization:", error);
    throw error;
  }
}

// Helper function to get user's sub-organization by email
export async function getUserSubOrganization(userEmail: string) {
  try {
    const response = await turnkeyServer.apiClient().getSubOrgIds({
      organizationId: process.env.NEXT_PUBLIC_ORGANIZATION_ID!,
      filterType: "EMAIL",
      filterValue: userEmail,
    });

    return response.organizationIds?.[0] || null;
  } catch (error) {
    console.error("Error getting user sub-organization:", error);
    throw error;
  }
}
