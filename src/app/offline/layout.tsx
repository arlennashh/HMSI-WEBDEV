import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mode Offline",
  description: "Halaman fallback saat koneksi internet terputus.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function OfflineLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
