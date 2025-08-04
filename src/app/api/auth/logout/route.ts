import { NextResponse } from "next/server";

export async function POST() {
  try {
    // Create response and clear the auth cookie
    const response = NextResponse.json({ success: true });

    // Clear the JWT cookie
    response.cookies.set("authToken", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      expires: new Date(0), // Set to past date to delete
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Error during logout:", error);
    return NextResponse.json({ error: "Logout failed" }, { status: 500 });
  }
}
