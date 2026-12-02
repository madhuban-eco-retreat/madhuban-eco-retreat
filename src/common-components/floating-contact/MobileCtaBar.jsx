"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaPhone, FaWhatsapp } from "react-icons/fa";
import { CalendarCheck } from "lucide-react";
import { TEL_HREF, waLink } from "@/lib/contact";
import { track } from "@/lib/analytics";

// These pages ship their own sticky "Book" bar, so a second one would stack.
const OWN_BAR_PREFIXES = [
  "/experiences/ratapani-hike-experience",
  "/experiences/ratapani-jungle-safari",
];

const ITEM =
  "flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 text-[12px] font-bold tracking-wide";

/**
 * Fixed bottom bar for phones: Call, WhatsApp, Book. Hidden from 768px up
 * (FloatingContactButtons covers desktop) and on pages with their own bar.
 * Call and WhatsApp clicks are reported by the global listener in Analytics;
 * Book reports begin_checkout here.
 */
export default function MobileCtaBar() {
  const pathname = usePathname() || "";
  if (pathname.startsWith("/admin")) return null;
  if (OWN_BAR_PREFIXES.some((p) => pathname.startsWith(p))) return null;

  return (
    <nav
      aria-label="Quick contact"
      data-link-location="floating"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-[#C8B99A] bg-[#FAF7F2] pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(58,49,35,0.12)] md:hidden"
    >
      <a href={TEL_HREF} aria-label="Call Madhuban Eco Retreat" className={`${ITEM} text-[#3A3123]`}>
        <FaPhone size={16} aria-hidden="true" />
        Call
      </a>
      <a
        href={waLink("Hi, I'd like to know more about staying at Madhuban Eco Retreat.")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className={`${ITEM} border-x border-[#E0D1BC] text-[#3A3123]`}
      >
        <FaWhatsapp size={18} aria-hidden="true" />
        WhatsApp
      </a>
      <Link
        href="/booking"
        onClick={() => track("begin_checkout", { item_id: "booking", currency: "INR" })}
        className={`${ITEM} bg-[#6E6146] text-[#FAF7F2]`}
      >
        <CalendarCheck size={18} aria-hidden="true" />
        Book
      </Link>
    </nav>
  );
}
