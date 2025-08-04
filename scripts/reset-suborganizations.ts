// scripts/reset-suborganizations.ts
// Run with: bunx tsx scripts/reset-suborganizations.ts

import { Turnkey } from "@turnkey/sdk-server";
import * as dotenv from "dotenv";

// Load environment variables
dotenv.config();

// TypeScript interfaces
interface DeleteResult {
  success: boolean;
  subOrgId: string;
  error?: string;
}

interface EnvironmentConfig {
  turnkeyApiPublicKey: string;
  turnkeyApiPrivateKey: string;
  organizationId: string;
}

// Initialize Turnkey server client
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

async function listAllSubOrganizations(): Promise<string[]> {
  try {
    console.log("🔍 Listing all sub-organizations...");
    console.log(`   Parent organization: ${config.organizationId}`);

    const response = await turnkeyServer.apiClient().getSubOrgIds({
      organizationId: config.organizationId,
    });

    const subOrgIds: string[] = response.organizationIds || [];
    console.log(`📋 Found ${subOrgIds.length} sub-organizations:`);

    subOrgIds.forEach((id: string, index: number) => {
      console.log(`  ${index + 1}. ${id}`);
    });

    if (subOrgIds.length === 0) {
      console.log("💡 No sub-organizations found. This could mean:");
      console.log("   - No sub-organizations have been created yet");
      console.log(
        "   - Your API keys belong to a different parent organization"
      );
      console.log(
        "   - Your API keys don't have permission to list sub-organizations"
      );
    }

    return subOrgIds;
  } catch (error) {
    console.error("❌ Error listing sub-organizations:", error);
    throw error;
  }
}

async function deleteSubOrganization(subOrgId: string): Promise<DeleteResult> {
  try {
    console.log(`🗑️  Deleting sub-organization: ${subOrgId}`);
    console.log(`    Using parent org: ${config.organizationId}`);

    // The correct way: use the sub-organization ID as the organizationId parameter
    // The API call is made FROM the parent org (via API keys) TO delete the sub-org
    await turnkeyServer.apiClient().deleteSubOrganization({
      organizationId: subOrgId, // The sub-organization to delete
      deleteWithoutExport: true, // Skip export, delete immediately
    });

    console.log(`✅ Successfully deleted: ${subOrgId}`);
    return { success: true, subOrgId };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error(`❌ Failed to delete ${subOrgId}:`, errorMessage);

    // Add more detailed error information
    if (
      error instanceof Error &&
      error.message.includes("organization mismatch")
    ) {
      console.error(`    Organization mismatch error:`);
      console.error(`    - Target sub-org: ${subOrgId}`);
      console.error(`    - Your parent org: ${config.organizationId}`);
      console.error(
        `    - This means the sub-org doesn't belong to your parent organization`
      );
      console.error(
        `    - Check if this sub-org was created under a different parent org`
      );
    }

    return { success: false, subOrgId, error: errorMessage };
  }
}

async function deleteAllSubOrganizations(): Promise<void> {
  try {
    const subOrgIds: string[] = await listAllSubOrganizations();

    if (subOrgIds.length === 0) {
      console.log("✨ No sub-organizations to delete.");
      return;
    }

    console.log(
      `\n⚠️  WARNING: About to delete ${subOrgIds.length} sub-organizations!`
    );
    console.log("⚠️  This action is IRREVERSIBLE!");
    console.log("⚠️  All wallets and keys will be permanently deleted!");

    // Check for confirmation flag
    if (process.argv.includes("--confirm-delete-all")) {
      console.log("\n🚀 Starting deletion process...");

      const results: DeleteResult[] = [];

      for (const subOrgId of subOrgIds) {
        const result: DeleteResult = await deleteSubOrganization(subOrgId);
        results.push(result);

        // Add a small delay to avoid rate limiting
        await new Promise<void>((resolve) => setTimeout(resolve, 1000));
      }

      // Summary
      const successful: DeleteResult[] = results.filter(
        (r: DeleteResult) => r.success
      );
      const failed: DeleteResult[] = results.filter(
        (r: DeleteResult) => !r.success
      );

      console.log("\n📊 Deletion Summary:");
      console.log(`✅ Successfully deleted: ${successful.length}`);
      console.log(`❌ Failed to delete: ${failed.length}`);

      if (failed.length > 0) {
        console.log("\n❌ Failed sub-organizations:");
        failed.forEach((f: DeleteResult) =>
          console.log(`   ${f.subOrgId}: ${f.error}`)
        );
      }

      console.log("\n✅ Deletion process completed!");
    } else {
      console.log("\n🛑 Deletion cancelled. To actually delete, run:");
      console.log(
        "   bunx tsx scripts/reset-suborganizations.ts --delete-all --confirm-delete-all"
      );
    }
  } catch (error) {
    console.error("❌ Error in deletion process:", error);
  }
}

async function deleteSpecificSubOrg(subOrgId: string): Promise<void> {
  try {
    console.log(`🎯 Deleting specific sub-organization: ${subOrgId}`);
    const result: DeleteResult = await deleteSubOrganization(subOrgId);

    if (result.success) {
      console.log("✅ Done!");
    } else {
      console.error(`❌ Failed: ${result.error}`);
      process.exit(1);
    }
  } catch (error) {
    console.error("❌ Failed:", error);
    process.exit(1);
  }
}

async function diagnoseOrganizationIssue(): Promise<void> {
  console.log("🔍 Diagnosing organization setup...");

  try {
    // Check if we can access our parent organization
    console.log(`✅ Parent Organization ID: ${config.organizationId}`);

    // Try to list sub-organizations
    const subOrgs: string[] = await listAllSubOrganizations();

    if (subOrgs.length > 0) {
      console.log(
        "✅ Successfully found sub-organizations under your parent org"
      );
      console.log("💡 The organization mismatch error suggests:");
      console.log(
        "   - The sub-org you're trying to delete was created under a different parent"
      );
      console.log("   - You may have multiple Turnkey organizations");
      console.log(
        "   - Check which organization the sub-org actually belongs to"
      );
    } else {
      console.log(
        "⚠️  No sub-organizations found under your parent organization"
      );
      console.log("💡 This could mean:");
      console.log(
        "   - The sub-orgs were created under a different parent organization"
      );
      console.log("   - Your API keys belong to a different organization");
      console.log("   - The sub-orgs have already been deleted");
    }
  } catch (error) {
    console.error("❌ Failed to diagnose organization setup:", error);
    console.log("💡 Suggestions:");
    console.log("   1. Double-check your NEXT_PUBLIC_ORGANIZATION_ID in .env");
    console.log("   2. Verify your API keys are for the correct organization");
    console.log(
      "   3. Check the Turnkey dashboard to see which org owns the sub-orgs"
    );
  }
}

function showHelp(): void {
  console.log("Usage:");
  console.log("  bunx tsx scripts/reset-suborganizations.ts --list");
  console.log("  bunx tsx scripts/reset-suborganizations.ts --diagnose");
  console.log(
    "  bunx tsx scripts/reset-suborganizations.ts --delete --sub-org <sub-org-id>"
  );
  console.log("  bunx tsx scripts/reset-suborganizations.ts --delete-all");
  console.log(
    "  bunx tsx scripts/reset-suborganizations.ts --delete-all --confirm-delete-all"
  );
  console.log("\nExamples:");
  console.log("  bunx tsx scripts/reset-suborganizations.ts --list");
  console.log("  bunx tsx scripts/reset-suborganizations.ts --diagnose");
  console.log(
    "  bunx tsx scripts/reset-suborganizations.ts --delete --sub-org abc123"
  );
  console.log(
    "  bunx tsx scripts/reset-suborganizations.ts --delete-all --confirm-delete-all"
  );
  console.log("\nOptions:");
  console.log("  --list                    List all sub-organizations");
  console.log("  --diagnose                Diagnose organization setup issues");
  console.log("  --delete --sub-org <id>   Delete a specific sub-organization");
  console.log(
    "  --delete-all              Show what would be deleted (dry run)"
  );
  console.log(
    "  --confirm-delete-all      Actually delete all sub-organizations"
  );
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
  console.log("🚀 Turnkey Sub-Organization Reset Tool");
  console.log("=====================================\n");

  // Validate environment
  validateEnvironment();

  const args: string[] = process.argv.slice(2);

  if (args.length === 0) {
    showHelp();
    return;
  }

  try {
    if (args.includes("--list")) {
      // Just list sub-organizations
      await listAllSubOrganizations();
    } else if (args.includes("--diagnose")) {
      // Diagnose organization setup issues
      await diagnoseOrganizationIssue();
    } else if (args.includes("--delete") && args.includes("--sub-org")) {
      // Delete a specific sub-organization
      const subOrgIndex: number = args.indexOf("--sub-org") + 1;
      const subOrgId: string = args[subOrgIndex];

      if (!subOrgId) {
        console.error(
          "❌ Please provide a sub-organization ID: --sub-org <id>"
        );
        process.exit(1);
      }

      await deleteSpecificSubOrg(subOrgId);
    } else if (args.includes("--delete-all")) {
      // Delete all sub-organizations
      await deleteAllSubOrganizations();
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
