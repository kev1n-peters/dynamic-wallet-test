import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";

// POST /api/auth/sync-user - Sync user after Dynamic authentication
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, email } = body;

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Check if user already exists in our database
    let user = await prisma.user.findUnique({
      where: { dynamicUserId: userId },
    });

    if (!user) {
      // Create new user in our database
      user = await prisma.user.create({
        data: {
          dynamicUserId: userId,
          email: email || null,
        },
      });
    } else if (email && user.email !== email) {
      // Update email if it has changed
      user = await prisma.user.update({
        where: { id: user.id },
        data: { email },
      });
    }

    // Generate JWT for our application session
    const sessionToken = jwt.sign(
      {
        userId: user.id,
        dynamicUserId: userId,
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
        dynamicUserId: user.dynamicUserId,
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