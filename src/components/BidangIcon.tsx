import React from "react";
import {
  Crown,
  Users,
  HeartHandshake,
  Handshake,
  Briefcase,
  Megaphone,
} from "lucide-react";
import type { Bidang } from "@/data/bidang";

interface BidangIconProps {
  name: Bidang["icon"];
  className?: string;
}

export function BidangIcon({ name, className = "h-5 w-5" }: BidangIconProps) {
  switch (name) {
    case "crown":
      return <Crown className={className} />;
    case "users":
      return <Users className={className} />;
    case "heart":
      return <HeartHandshake className={className} />;
    case "handshake":
      return <Handshake className={className} />;
    case "briefcase":
      return <Briefcase className={className} />;
    case "megaphone":
      return <Megaphone className={className} />;
  }
}
