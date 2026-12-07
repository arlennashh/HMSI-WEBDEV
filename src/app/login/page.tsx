import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginClient } from "@/components/LoginClient";

export const metadata: Metadata = {
  title: "Login Pengurus",
  description:
    "Login ke Portal Pengurus dan Absensi HMSI Universitas Sangga Buana YPKP Bandung.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/portal");
  }

  return <LoginClient />;
}
