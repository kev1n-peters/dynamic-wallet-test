import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";

// POST /api/auth/sync-user - Sync user after Turnkey authentication
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { organizationId, userId } = body;

    if (!organizationId || !userId) {
      return NextResponse.json(
        { error: "Organization ID and User ID are required" },
        { status: 400 }
      );
    }

    // Check if user already exists in our database
    let user = await prisma.user.findUnique({
      where: { turnkeySubOrgId: organizationId },
    });

    if (!user) {
      // Create new user in our database
      user = await prisma.user.create({
        data: {
          turnkeySubOrgId: organizationId,
          // Note: We don't have email from the session,
          // but it's optional in our schema
        },
      });
    }

    // Generate JWT for our application session
    const sessionToken = jwt.sign(
      {
        userId: user.id,
        turnkeySubOrgId: organizationId,
        turnkeyUserId: userId,
      },
      process.env.JWT_SECRET!,
      { expiresIn: "24h" }
    );

    // Set the JWT as an httpOnly cookie
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        turnkeySubOrgId: user.turnkeySubOrgId,
      },
    });

    response.cookies.set("authToken", sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 24 * 60 * 60, // 24 hours
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Error syncing user:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: "User sync failed" }, { status: 500 });
  }
}
