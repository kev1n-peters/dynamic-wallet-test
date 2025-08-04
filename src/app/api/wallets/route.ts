import { NextRequest, NextResponse } from "next/server";
import { createWallet, getUserWithWallets } from "@/lib/prisma";

// GET /api/wallets - Get user's wallets
export async function GET(request: NextRequest) {
  try {
    // Extract JWT from cookie or Authorization header
    const token =
      request.cookies.get("authToken")?.value ||
      request.headers.get("authorization")?.split(" ")[1];

    if (!token) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    // Get user and their wallets (authentication happens inside the function)
    const userWithWallets = await getUserWithWallets(token);

    return NextResponse.json({
      success: true,
      user: userWithWallets,
    });
  } catch (error) {
    console.error("Error fetching wallets:", error);

    if (error instanceof Error) {
      // Handle specific authentication errors
      if (
        error.message.includes("token") ||
        error.message.includes("Dynamic")
      ) {
        return NextResponse.json({ error: error.message }, { status: 401 });
      }
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/wallets - Create a new wallet
export async function POST(request: NextRequest) {
  try {
    // Extract JWT from cookie or Authorization header
    const token =
      request.cookies.get("authToken")?.value ||
      request.headers.get("authorization")?.split(" ")[1];

    if (!token) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { address, chainId, walletType, label } = body;

    // Validate required fields
    if (!address || !chainId) {
      return NextResponse.json(
        { error: "Address and chainId are required" },
        { status: 400 }
      );
    }

    // Create wallet (authentication happens inside the function)
    const wallet = await createWallet(token, {
      address,
      chainId: parseInt(chainId),
      walletType,
      label,
    });

    return NextResponse.json({
      success: true,
      wallet,
    });
  } catch (error) {
    console.error("Error creating wallet:", error);

    if (error instanceof Error) {
      // Handle specific authentication errors
      if (
        error.message.includes("token") ||
        error.message.includes("Dynamic")
      ) {
        return NextResponse.json({ error: error.message }, { status: 401 });
      }

      // Handle validation errors
      if (
        error.message.includes("already exists") ||
        error.message.includes("unique")
      ) {
        return NextResponse.json(
          { error: "Wallet address already exists" },
          { status: 409 }
        );
      }
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
