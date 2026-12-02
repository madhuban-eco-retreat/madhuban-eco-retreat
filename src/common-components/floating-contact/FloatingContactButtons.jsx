"use client";
import Link from "next/link";
import { FaPhone, FaWhatsapp } from "react-icons/fa";
import { CalendarCheck } from "lucide-react";
import { phone } from "@/utills/constants";

/**
 * Contact shortcuts on every marketing page.
 *
 * - Desktop (md and up): the two small Call + WhatsApp buttons fixed to the
 *   right edge, as before.
 * - Phones: a bottom bar with Call, WhatsApp and Book, so the three actions a
 *   mobile visitor wants are always one tap away without covering content.
 *   A spacer of the same height is rendered so the footer is never hidden
 *   behind the bar.
 *
 * Deliberately NOT a popup/modal (see the note in (marketing)/layout.js).
 * The number comes from the shared constant, like the header and footer.
 */
export default function FloatingContactButtons() {
  const tel = `tel:+${phone}`;
  const whatsapp = `https://wa.me/${phone}`;

  return (
    <>
      <div className="hidden md:flex fixed right-6 bottom-28 z-40 flex-col gap-3">
        <a
          href={tel}
          aria-label="Call Madhuban Eco Retreat"
          title="Call Us"
          className="flex items-center justify-center w-14 h-14 rounded-full bg-earth-brown text-warm-beige shadow-lg hover:bg-[rgb(132,116,85)] hover:scale-105 transition-all duration-200"
        >
          <FaPhone size={20} />
        </a>
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with Madhuban Eco Retreat on WhatsApp"
          title="WhatsApp"
          className="flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] text-white shadow-lg hover:bg-[#1da851] hover:scale-105 transition-all duration-200"
        >
          <FaWhatsapp size={24} />
        </a>
      </div>

      {/* Mobile bottom bar */}
      <div aria-hidden="true" className="md:hidden h-16" />
      <nav
        aria-label="Quick contact"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-3 bg-earth-brown text-warm-beige shadow-[0_-4px_16px_rgba(0,0,0,0.15)] pb-[env(safe-area-inset-bottom)]"
      >
        <a href={tel} className="flex flex-col items-center justify-center gap-1 h-16 text-xs font-medium">
          <FaPhone size={18} aria-hidden="true" />
          Call
        </a>
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center justify-center gap-1 h-16 text-xs font-medium border-x border-warm-beige/20"
        >
          <FaWhatsapp size={20} aria-hidden="true" />
          WhatsApp
        </a>
        <Link href="/booking" className="flex flex-col items-center justify-center gap-1 h-16 text-xs font-bold bg-warm-beige text-earth-brown">
          <CalendarCheck className="w-5 h-5" aria-hidden="true" />
          Book
        </Link>
      </nav>
    </>
  );
}
