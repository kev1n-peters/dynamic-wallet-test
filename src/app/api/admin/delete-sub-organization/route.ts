import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { turnkeyServer } from "@/lib/turnkey-server";
import { prisma } from "@/lib/prisma";

// POST /api/admin/delete-sub-organization - Delete a Turnkey sub-organization
export async function POST(request: NextRequest) {
  try {
    // Verify admin authentication (you might want to add admin role checking)
    const token =
      request.cookies.get("authToken")?.value ||
      request.headers.get("authorization")?.split(" ")[1];

    if (!token) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    try {
      jwt.verify(token, process.env.JWT_SECRET!);
    } catch (error) {
      return NextResponse.json(
        { error: "Invalid or expired token" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { subOrganizationId, deleteWithoutExport = false } = body;

    if (!subOrganizationId) {
      return NextResponse.json(
        { error: "Sub-organization ID is required" },
        { status: 400 }
      );
    }

    console.log(`Attempting to delete sub-organization: ${subOrganizationId}`);

    // Delete the sub-organization via Turnkey API
    const deleteResult = await turnkeyServer.apiClient().deleteSubOrganization({
      organizationId: subOrganizationId, // The sub-org to delete
      deleteWithoutExport: deleteWithoutExport,
    });

    console.log("Turnkey delete result:", deleteResult);

    // If successful, also remove the user from our database
    try {
      const deletedUser = await prisma.user.delete({
        where: { turnkeySubOrgId: subOrganizationId },
        include: { wallets: true },
      });

      console.log(`Deleted user from database:`, deletedUser);
    } catch (dbError) {
      console.warn("User not found in database or already deleted:", dbError);
      // Continue even if user doesn't exist in our DB
    }

    return NextResponse.json({
      success: true,
      message: "Sub-organization deleted successfully",
      activity: deleteResult.activity,
      deletedSubOrganizationId: subOrganizationId,
    });
  } catch (error) {
    console.error("Error deleting sub-organization:", error);

    if (error instanceof Error) {
      // Handle specific Turnkey API errors
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Sub-organization not found" },
          { status: 404 }
        );
      }

      if (error.message.includes("permission")) {
        return NextResponse.json(
          { error: "Insufficient permissions to delete sub-organization" },
          { status: 403 }
        );
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to delete sub-organization" },
      { status: 500 }
    );
  }
}

// GET /api/admin/delete-sub-organization - List all sub-organizations (for admin interface)
export async function GET(request: NextRequest) {
  try {
    // Verify admin authentication
    const token =
      request.cookies.get("authToken")?.value ||
      request.headers.get("authorization")?.split(" ")[1];

    if (!token) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    try {
      jwt.verify(token, process.env.JWT_SECRET!);
    } catch (error) {
      return NextResponse.json(
        { error: "Invalid or expired token" },
        { status: 401 }
      );
    }

    // Get all users from database with their Turnkey sub-org IDs
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        turnkeySubOrgId: true,
        createdAt: true,
        wallets: {
          select: {
            id: true,
            address: true,
            chainId: true,
            walletType: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      users: users,
      total: users.length,
    });
  } catch (error) {
    console.error("Error fetching sub-organizations:", error);

    return NextResponse.json(
      { error: "Failed to fetch sub-organizations" },
      { status: 500 }
    );
  }
}
