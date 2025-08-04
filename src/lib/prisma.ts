import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ["query"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

// Types for JWT payload
interface JWTPayload {
  userId: string;
  iat?: number;
  exp?: number;
}

// Helper function to verify JWT and get user
export async function getAuthenticatedUser(token: string) {
  if (!token) {
    throw new Error("No authentication token provided");
  }

  try {
    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JWTPayload;
    const { userId } = decoded;

    if (!userId) {
      throw new Error("Invalid token: missing userId");
    }

    // Look up user in database to get their Turnkey sub-organization ID
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        turnkeySubOrgId: true,
        name: true,
      },
    });

    if (!user) {
      throw new Error("User not found");
    }

    if (!user.turnkeySubOrgId) {
      throw new Error("User not associated with a Turnkey sub-organization");
    }

    return user;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error("Invalid or expired token");
    }
    throw error;
  }
}

// Authenticated function to create a user (during signup)
export async function createUser(
  token: string,
  data: {
    email: string;
    name?: string;
    turnkeySubOrgId: string;
  }
) {
  // For user creation, we still need to verify the JWT was issued by our system
  // but the user won't exist in our DB yet
  if (!token) {
    throw new Error("No authentication token provided");
  }

  try {
    jwt.verify(token, process.env.JWT_SECRET!);
  } catch (error) {
    throw new Error("Invalid or expired token");
  }

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: data.email },
  });

  if (existingUser) {
    throw new Error("User with this email already exists");
  }

  // Create new user with Turnkey sub-organization ID
  const user = await prisma.user.create({
    data: {
      email: data.email,
      name: data.name,
      turnkeySubOrgId: data.turnkeySubOrgId,
    },
  });

  return user;
}

// Authenticated function to create a wallet
export async function createWallet(
  token: string,
  data: {
    address: string;
    chainId: number;
    walletType?: "EXTERNAL" | "EMBEDDED" | "SMART";
    label?: string;
  }
) {
  // Verify authentication and get user
  const user = await getAuthenticatedUser(token);

  // Create wallet for the authenticated user
  const wallet = await prisma.wallet.create({
    data: {
      userId: user.id,
      address: data.address,
      chainId: data.chainId,
      walletType: data.walletType || "EXTERNAL",
      label: data.label,
    },
  });

  return wallet;
}

// Authenticated function to get user with wallets
export async function getUserWithWallets(token: string) {
  // Verify authentication and get user
  const user = await getAuthenticatedUser(token);

  // Get user with all their wallets
  const userWithWallets = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      wallets: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return userWithWallets;
}

// Authenticated function to get user's wallets by chain
export async function getUserWalletsByChain(token: string, chainId: number) {
  // Verify authentication and get user
  const user = await getAuthenticatedUser(token);

  const wallets = await prisma.wallet.findMany({
    where: {
      userId: user.id,
      chainId: chainId,
      isActive: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return wallets;
}
