// scripts/delete-user.ts
// Run with: bunx tsx scripts/delete-user.ts

import { Turnkey } from "@turnkey/sdk-server";
import * as dotenv from "dotenv";

// Load environment variables
dotenv.config();

// TypeScript interfaces
interface DeleteUserResult {
  success: boolean;
  userId?: string;
  organizationId?: string;
  error?: string;
}

interface EnvironmentConfig {
  turnkeyApiPublicKey: string;
  turnkeyApiPrivateKey: string;
  organizationId: string;
}

// Initialize Turnkey client
const getEnvironmentConfig = (): EnvironmentConfig => {
  const turnkeyApiPublicKey = process.env.TURNKEY_API_PUBLIC_KEY;
  const turnkeyApiPrivateKey = process.env.TURNKEY_API_PRIVATE_KEY;
  const organizationId = process.env.NEXT_PUBLIC_ORGANIZATION_ID;

  if (!turnkeyApiPublicKey || !turnkeyApiPrivateKey || !organizationId) {
    throw new Error("Missing required environment variables");
  }

  return {
    turnkeyApiPublicKey,
    turnkeyApiPrivateKey,
    organizationId,
  };
};

const config = getEnvironmentConfig();

const turnkeyServer = new Turnkey({
  apiBaseUrl: "https://api.turnkey.com",
  apiPublicKey: config.turnkeyApiPublicKey,
  apiPrivateKey: config.turnkeyApiPrivateKey,
  defaultOrganizationId: config.organizationId,
});

async function listUsers(organizationId?: string): Promise<void> {
  try {
    const targetOrgId = organizationId || config.organizationId;
    console.log(`👥 Listing users in organization: ${targetOrgId}`);

    const response = await turnkeyServer.apiClient().getUsers({
      organizationId: targetOrgId,
    });

    const users = response.users || [];
    console.log(`📋 Found ${users.length} users:`);

    users.forEach((user, index: number) => {
      console.log(`  ${index + 1}. ${user.userName}`);
      console.log(`     User ID: ${user.userId}`);
      console.log(`     Tags: ${user.userTags?.join(", ") || "None"}`);
      console.log(`     API Keys: ${user.apiKeys?.length || 0}`);
      console.log(`     Authenticators: ${user.authenticators?.length || 0}`);
      console.log("");
    });
  } catch (error) {
    console.error("❌ Error listing users:", error);
    throw error;
  }
}

async function deleteUser(
  userId: string,
  organizationId?: string
): Promise<DeleteUserResult> {
  try {
    const targetOrgId = organizationId || config.organizationId;
    console.log(`🗑️  Deleting user from Turnkey...`);
    console.log(`   User ID: ${userId}`);
    console.log(`   Organization: ${targetOrgId}`);

    const deleteResult = await turnkeyServer.apiClient().deleteUsers({
      organizationId: targetOrgId,
      userIds: [userId],
    });

    console.log(`✅ Successfully deleted user: ${userId}`);
    console.log(`   Activity ID: ${deleteResult.activity?.id}`);

    return {
      success: true,
      userId,
      organizationId: targetOrgId,
    };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error(`❌ Failed to delete user ${userId}:`, errorMessage);

    if (error instanceof Error) {
      if (error.message.includes("organization mismatch")) {
        console.error(
          `    - Organization mismatch: user may not belong to this organization`
        );
      } else if (error.message.includes("not found")) {
        console.error(`    - User not found in organization`);
      } else if (error.message.includes("permission")) {
        console.error(`    - Insufficient permissions to delete user`);
      }
    }

    return {
      success: false,
      userId,
      organizationId: organizationId || config.organizationId,
      error: errorMessage,
    };
  }
}

async function deleteMultipleUsers(
  userIds: string[],
  organizationId?: string
): Promise<void> {
  try {
    const targetOrgId = organizationId || config.organizationId;
    console.log(`🗑️  Deleting ${userIds.length} users from Turnkey...`);
    console.log(`   Organization: ${targetOrgId}`);
    console.log(`   User IDs: ${userIds.join(", ")}`);

    const deleteResult = await turnkeyServer.apiClient().deleteUsers({
      organizationId: targetOrgId,
      userIds: userIds,
    });

    console.log(`✅ Successfully deleted ${userIds.length} users`);
    console.log(`   Activity ID: ${deleteResult.activity?.id}`);
  } catch (error) {
    console.error("❌ Error deleting multiple users:", error);
    throw error;
  }
}

async function deleteUserById(
  userId: string,
  organizationId?: string
): Promise<void> {
  try {
    if (!userId) {
      console.error("❌ User ID is required");
      process.exit(1);
    }

    const result = await deleteUser(userId, organizationId);

    if (result.success) {
      console.log(`✅ User deleted successfully from Turnkey`);
    } else {
      console.error(`❌ Failed to delete user: ${result.error}`);
      process.exit(1);
    }
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

async function deleteUsersByIds(
  userIds: string[],
  organizationId?: string
): Promise<void> {
  try {
    if (!userIds || userIds.length === 0) {
      console.error("❌ At least one user ID is required");
      process.exit(1);
    }

    if (userIds.length === 1) {
      await deleteUserById(userIds[0], organizationId);
    } else {
      await deleteMultipleUsers(userIds, organizationId);
    }
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

function showHelp(): void {
  console.log("Usage:");
  console.log("  bunx tsx scripts/delete-user.ts --list [--org <org-id>]");
  console.log(
    "  bunx tsx scripts/delete-user.ts --user-id <user-id> [--org <org-id>]"
  );
  console.log(
    "  bunx tsx scripts/delete-user.ts --user-ids <id1,id2,id3> [--org <org-id>]"
  );
  console.log("\nExamples:");
  console.log("  bunx tsx scripts/delete-user.ts --list");
  console.log("  bunx tsx scripts/delete-user.ts --list --org sub-org-123");
  console.log("  bunx tsx scripts/delete-user.ts --user-id user-abc123");
  console.log("  bunx tsx scripts/delete-user.ts --user-ids user1,user2,user3");
  console.log(
    "  bunx tsx scripts/delete-user.ts --user-id user-abc123 --org sub-org-123"
  );
  console.log("\nOptions:");
  console.log("  --list                List all users in organization");
  console.log("  --user-id <id>        Delete a single user by ID");
  console.log(
    "  --user-ids <ids>      Delete multiple users by IDs (comma-separated)"
  );
  console.log(
    "  --org <org-id>        Target organization (defaults to parent org)"
  );
  console.log("\nNote:");
  console.log("  This script only deletes users from Turnkey organizations.");
  console.log("  It does not affect any local database records.");
}

function validateEnvironment(): void {
  const required: string[] = [
    "TURNKEY_API_PUBLIC_KEY",
    "TURNKEY_API_PRIVATE_KEY",
    "NEXT_PUBLIC_ORGANIZATION_ID",
  ];

  const missing: string[] = required.filter((key: string) => !process.env[key]);

  if (missing.length > 0) {
    console.error("❌ Missing required environment variables:");
    missing.forEach((key: string) => console.error(`   - ${key}`));
    console.error("\nMake sure your .env file is properly configured.");
    process.exit(1);
  }
}

// Main execution
async function main(): Promise<void> {
  console.log("🗑️  Turnkey User Deletion Tool");
  console.log("==============================\n");

  // Validate environment
  validateEnvironment();

  const args: string[] = process.argv.slice(2);

  if (args.length === 0) {
    showHelp();
    return;
  }

  try {
    const orgIndex = args.indexOf("--org");
    const targetOrg = orgIndex !== -1 ? args[orgIndex + 1] : undefined;

    if (args.includes("--list")) {
      await listUsers(targetOrg);
    } else if (args.includes("--user-id")) {
      const userIdIndex: number = args.indexOf("--user-id") + 1;
      const userId: string = args[userIdIndex];

      if (!userId) {
        console.error("❌ Please provide a user ID: --user-id <id>");
        process.exit(1);
      }

      await deleteUserById(userId, targetOrg);
    } else if (args.includes("--user-ids")) {
      const userIdsIndex: number = args.indexOf("--user-ids") + 1;
      const userIdsString: string = args[userIdsIndex];

      if (!userIdsString) {
        console.error("❌ Please provide user IDs: --user-ids <id1,id2,id3>");
        process.exit(1);
      }

      const userIds: string[] = userIdsString.split(",").map((id) => id.trim());
      await deleteUsersByIds(userIds, targetOrg);
    } else {
      console.error("❌ Invalid arguments");
      showHelp();
      process.exit(1);
    }
  } catch (error) {
    console.error("❌ Script failed:", error);
    process.exit(1);
  }
}

// Handle unhandled rejections
process.on(
  "unhandledRejection",
  (reason: unknown, promise: Promise<unknown>) => {
    console.error("❌ Unhandled Rejection at:", promise, "reason:", reason);
    process.exit(1);
  }
);

// Run the script
main().catch((error: unknown) => {
  console.error("❌ Script error:", error);
  process.exit(1);
});
