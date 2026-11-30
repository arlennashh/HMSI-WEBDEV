import { NextResponse } from "next/server";
import { touchSession } from "@/lib/auth";

export async function GET() {
  const user = await touchSession();
  return NextResponse.json({ user });
}
