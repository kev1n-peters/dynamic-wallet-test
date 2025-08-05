import { NextRequest, NextResponse } from "next/server";
import jwt, { JwtPayload } from "jsonwebtoken";
import { JwksClient } from "jwks-rsa";
import { prisma } from "@/lib/prisma";

// Initialize JWKS client for Dynamic
const jwksUrl = `https://app.dynamic.xyz/api/v0/sdk/${process.env.NEXT_PUBLIC_DYNAMIC_ENVIRONMENT_ID}/.well-known/jwks`;

const client = new JwksClient({
  jwksUri: jwksUrl,
  rateLimit: true,
  cache: true,
  cacheMaxEntries: 5, // Maximum number of cached keys
  cacheMaxAge: 600000, // Cache duration in milliseconds (10 minutes)
});

// Function to validate Dynamic JWT
async function validateDynamicJWT(token: string): Promise<JwtPayload> {
  try {
    // Get the signing key from JWKS
    const signingKey = await client.getSigningKey();
    const publicKey = signingKey.getPublicKey();

    // Verify the JWT
    const decodedToken = jwt.verify(token, publicKey, {
      ignoreExpiration: false,
    }) as JwtPayload;

    // Check for additional auth requirements
    if (
      decodedToken.scopes &&
      Array.isArray(decodedToken.scopes) &&
      decodedToken.scopes.includes("requiresAdditionalAuth")
    ) {
      throw new Error("Additional verification required");
    }

    return decodedToken;
  } catch (error) {
    console.error("JWT validation error:", error);
    throw error;
  }
}

// POST /api/auth/sync-user - Sync user after Dynamic authentication
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    const { useDb = false } = body; // Default to false for easier testing

    // Extract JWT from Authorization header
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.substring(7)
      : null;

    if (!token) {
      return NextResponse.json(
        { error: "Authorization token required" },
        { status: 401 }
      );
    }

    // Validate the Dynamic JWT
    let decodedToken: JwtPayload;
    try {
      console.log("Validating JWT token...");
      console.log("JWKS URL:", jwksUrl);
      decodedToken = await validateDynamicJWT(token);
      console.log("Token validated successfully:", {
        sub: decodedToken.sub,
        email: decodedToken.email,
      });
    } catch (error) {
      console.error("Token validation failed:", error);
      return NextResponse.json(
        { error: "Invalid or expired token" },
        { status: 401 }
      );
    }

    console.log(`Decoded token:`, decodedToken);

    const userId = decodedToken.sub || decodedToken.userId;
    const email = decodedToken.email;

    if (!userId) {
      return NextResponse.json(
        { error: "User ID not found in token" },
        { status: 400 }
      );
    }

    let user;

    if (useDb) {
      // Use database operations
      console.log("Using database for user sync");

      // Check if user already exists in our database
      user = await prisma.user.findUnique({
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
    } else {
      // Skip database, create user object from token data
      console.log("Skipping database, using token data only");
      user = {
        id: userId, // Use Dynamic user ID as our ID when not using DB
        dynamicUserId: userId,
        email: email || null,
        name: null,
      };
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
      // JWT specific errors
      if (error.name === "JsonWebTokenError") {
        return NextResponse.json(
          { error: "Invalid token format" },
          { status: 401 }
        );
      }
      if (error.name === "TokenExpiredError") {
        return NextResponse.json(
          { error: "Token has expired" },
          { status: 401 }
        );
      }
      if (error.message.includes("Additional verification required")) {
        return NextResponse.json({ error: error.message }, { status: 403 });
      }

      // Database errors
      if (error.message.includes("unique constraint")) {
        return NextResponse.json(
          { error: "User already exists" },
          { status: 409 }
        );
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: "User sync failed" }, { status: 500 });
  }
}
