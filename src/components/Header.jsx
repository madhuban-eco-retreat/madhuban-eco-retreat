// src/components/MainNavigation.js
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Phone, Mail, ChevronDown } from "lucide-react";
import { TEL_HREF, WA_URL } from "@/lib/contact";
import { track } from "@/lib/analytics";
import {
  FaInstagram,
  FaFacebookF,
  FaYoutube,
  FaLinkedinIn,
  FaWhatsapp,
} from "react-icons/fa";
import {
  facebook,
  gmail,
  instagram,
  linkedin,
  youtube,
} from "@/utills/constants";
import { isLandingRoute } from "@/utills/landingRoutes";

// Navigation is grouped by what guests come for, with the pages that earn
// bookings (stays, day outing, safari) at the top level. Five groups plus
// Book Now fit inside max-w-6xl on xl screens; the mobile drawer shows the
// same groups as accordions so nothing is hidden behind a second level.
export const navGroups = [
  {
    name: "Stays",
    path: "/stay-in-ratapani-tiger-reserve",
    links: [
      { name: "Safari Tent", path: "/stay-in-ratapani-tiger-reserve/safari-tent" },
      { name: "Pool Side Villa", path: "/stay-in-ratapani-tiger-reserve/pool-side-villa" },
      { name: "Mud House", path: "/stay-in-ratapani-tiger-reserve/mud-house-standard" },
      { name: "Glamping Tent", path: "/stay-in-ratapani-tiger-reserve/glamping-tents" },
      { name: "Camping Tent", path: "/stay-in-ratapani-tiger-reserve/camping-tent" },
      { name: "Compare all stays", path: "/stay-in-ratapani-tiger-reserve" },
    ],
  },
  { name: "Day Outing", path: "/day-outing" },
  {
    name: "Safari & Experiences",
    path: "/experiences",
    links: [
      { name: "Ratapani Tiger Safari", path: "/ratapani-tiger-safari" },
      { name: "Jungle Safari Packages", path: "/experiences/ratapani-jungle-safari" },
      { name: "Ratapani Hike", path: "/experiences/ratapani-hike-experience" },
      { name: "Bird Watching", path: "/experiences/bird-watching-and-wilderness" },
      { name: "Forest Walks", path: "/experiences/forest-walks-and-nature-trails" },
      { name: "Activities", path: "/experiences/recreational-facilities" },
      { name: "All experiences", path: "/experiences" },
    ],
  },
  {
    name: "Plan Your Trip",
    path: "/resorts-near-bhopal",
    links: [
      { name: "Resorts Near Bhopal", path: "/resorts-near-bhopal" },
      { name: "Things to Do Near Bhopal", path: "/nearby-attractions" },
      { name: "Dining", path: "/dining" },
      { name: "Gallery", path: "/gallery" },
      { name: "Blog", path: "/blogs" },
    ],
  },
  {
    name: "About",
    path: "/about-us",
    links: [
      { name: "Our Story", path: "/about-us" },
      { name: "Contact", path: "/contact-us" },
    ],
  },
];

// Vector icons rather than the previous raster brand logos: these inherit
// currentColor, so the bar's contrast colour actually applies to them. A
// colour class on an <img> does nothing.
const socialLinks = [
  { name: "Instagram", href: instagram, Icon: FaInstagram },
  { name: "Facebook", href: facebook, Icon: FaFacebookF },
  { name: "YouTube", href: youtube, Icon: FaYoutube },
  { name: "LinkedIn", href: linkedin, Icon: FaLinkedinIn },
  { name: "WhatsApp", href: WA_URL, Icon: FaWhatsapp },
];

const isNavActive = (pathname, itemPath) => {
  if (itemPath === "/") return pathname === "/";
  return pathname.startsWith(itemPath);
};

const LOGO =
  "https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/logo/Madhuban_Logo_tight_crop.svg";

// Utility links in the slim top bar, the way lodge sites keep secondary pages
// out of the main menu.
const utilityLinks = [
  { name: "Gallery", path: "/gallery" },
  { name: "Blog", path: "/blogs" },
  { name: "Contact Us", path: "/contact-us" },
];

/*
 * Type scale for the header, kept deliberately quiet:
 *  - menu items: Lato 15px, medium, warm brown, no serif (the serif is kept
 *    for the brand name only, so the two never compete)
 *  - brand name: Playfair, spaced capitals, as on the brand stationery
 *  - top bar: Lato 13px
 */
const NAV_ITEM =
  "relative inline-flex items-center gap-1 px-3 py-2 font-body text-[15px] font-medium tracking-[0.01em] text-[#5C5038] hover:text-earth-brown transition-colors whitespace-nowrap";

const MainNavigation = () => {
  const pathname = usePathname();
  // The drawer remembers the page it was opened on, so navigating anywhere
  // closes it without an effect.
  const [openedOn, setOpenedOn] = useState(null);
  const isMenuOpen = openedOn === pathname;
  const setIsMenuOpen = (open) => setOpenedOn(open ? pathname : null);
  const [openGroup, setOpenGroup] = useState(null);

  if (isLandingRoute(pathname)) return null;

  const groupActive = (group) =>
    isNavActive(pathname, group.path) ||
    (group.links || []).some((l) => isNavActive(pathname, l.path));

  return (
    <>
      {/* Top bar: normal flow, so it scrolls away and the sticky bar below
          stays compact. A sibling of the sticky header on purpose: a sticky
          element is confined to its parent's box. */}
      <div className="hidden lg:block bg-earth-brown text-warm-beige">
        <div className="max-w-[1320px] mx-auto px-6 h-9 flex justify-between items-center font-body text-[13px]">
          <div className="flex items-center gap-5">
            <a
              href={TEL_HREF}
              onClick={() => track("click_call", { page_path: pathname, link_location: "header" })}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
            >
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              +91 97705 58419
            </a>
            <a href={`mailto:${gmail}`} className="inline-flex items-center gap-1.5 hover:text-white transition-colors">
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              {gmail}
            </a>
          </div>
          <div className="flex items-center gap-5">
            <nav aria-label="Secondary" className="flex items-center">
              {utilityLinks.map((link, i) => (
                <span key={link.path} className="flex items-center">
                  {i > 0 && <span className="mx-3 h-3 w-px bg-warm-beige/40" aria-hidden="true" />}
                  <Link href={link.path} className="hover:text-white transition-colors">
                    {link.name}
                  </Link>
                </span>
              ))}
            </nav>
            <div className="flex items-center gap-1 border-l border-warm-beige/30 pl-4">
              {socialLinks.map(({ name, href, Icon }) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={name}
                  title={name}
                  className="inline-flex items-center justify-center w-7 h-7 text-warm-beige/80 hover:text-white transition-colors"
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <header className="sticky top-0 z-50 w-full bg-[#EDE3D3]/95 backdrop-blur supports-[backdrop-filter]:bg-[#EDE3D3]/90 border-b border-earth-brown/10">
        <div className="max-w-[1320px] mx-auto px-4 lg:px-6 h-[68px] md:h-[76px] flex items-center justify-between gap-6">
          {/* Brand: tree mark + spaced wordmark, as on the stationery */}
          <Link href="/" aria-label="Madhuban Eco Retreat, home" className="flex items-center gap-3 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={LOGO} alt="" className="h-11 md:h-12 w-auto" />
            <span className="flex flex-col leading-none">
              <span className="font-primary text-[19px] md:text-[21px] tracking-[0.2em] text-earth-brown">MADHUBAN</span>
              <span className="mt-1.5 font-body text-[9.5px] md:text-[10px] font-bold tracking-[0.28em] text-brand-bronze">
                ECO RETREAT · RATAPANI
              </span>
            </span>
          </Link>

          {/* Desktop menu */}
          <nav aria-label="Main" className="hidden xl:flex flex-1 justify-center items-center">
            {navGroups.map((group) => {
              const active = groupActive(group);
              const underline = `after:absolute after:left-3 after:right-3 after:-bottom-0.5 after:h-px after:bg-earth-brown after:transition-transform after:duration-300 after:origin-left ${
                active ? "after:scale-x-100" : "after:scale-x-0 hover:after:scale-x-100"
              }`;
              if (!group.links) {
                return (
                  <Link key={group.name} href={group.path} className={`${NAV_ITEM} ${underline}`}>
                    {group.name}
                  </Link>
                );
              }
              // Opens on hover and on keyboard focus; the label links to the hub.
              return (
                <div key={group.name} className="relative group">
                  <Link href={group.path} aria-haspopup="true" className={`${NAV_ITEM} ${underline}`}>
                    {group.name}
                    <ChevronDown className="w-3.5 h-3.5 opacity-70 transition-transform duration-200 group-hover:rotate-180" aria-hidden="true" />
                  </Link>
                  <div className="absolute left-1/2 -translate-x-1/2 top-full pt-3 opacity-0 invisible translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 transition-all duration-200">
                    <ul className="min-w-[230px] rounded-xl bg-white py-2 shadow-[0_12px_32px_rgba(58,49,35,0.14)] ring-1 ring-earth-brown/10">
                      {group.links.map((link) => (
                        <li key={link.path + link.name}>
                          <Link
                            href={link.path}
                            className={`block px-5 py-2 font-body text-[14.5px] transition-colors hover:bg-[#F6F1E8] hover:text-earth-brown ${
                              pathname === link.path ? "text-earth-brown font-bold" : "text-charcoal/85"
                            }`}
                          >
                            {link.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/booking"
              className="hidden sm:inline-flex items-center justify-center rounded-full bg-earth-brown px-6 h-11 font-body text-[15px] font-bold tracking-[0.02em] text-ivory hover:bg-earth-brown-light transition-colors whitespace-nowrap"
            >
              Book Now
            </Link>
            <button
              type="button"
              className="xl:hidden inline-flex items-center justify-center w-11 h-11 -mr-2 text-earth-brown"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile and tablet drawer */}
        <div
          className={`xl:hidden fixed inset-x-0 top-[68px] md:top-[76px] bottom-0 z-40 bg-ivory transition-[opacity,transform] duration-300 ${
            isMenuOpen ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2 pointer-events-none"
          }`}
          aria-hidden={!isMenuOpen}
        >
          <nav aria-label="Main" className="h-full overflow-y-auto px-6 pt-4 pb-28">
            <ul className="divide-y divide-earth-brown/10">
              <li>
                <Link href="/" onClick={() => setIsMenuOpen(false)} className="block py-4 font-body text-[17px] font-medium text-charcoal">
                  Home
                </Link>
              </li>
              {navGroups.map((group) => (
                <li key={group.name}>
                  {group.links ? (
                    <>
                      <button
                        type="button"
                        aria-expanded={openGroup === group.name}
                        onClick={() => setOpenGroup(openGroup === group.name ? null : group.name)}
                        className="w-full flex justify-between items-center py-4 text-left font-body text-[17px] font-medium text-charcoal"
                      >
                        {group.name}
                        <ChevronDown
                          className={`w-5 h-5 text-earth-brown transition-transform ${openGroup === group.name ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                      {openGroup === group.name && (
                        <ul className="pb-3 pl-3 border-l border-earth-brown/20 ml-1">
                          {group.links.map((link) => (
                            <li key={link.path + link.name}>
                              <Link
                                href={link.path}
                                onClick={() => setIsMenuOpen(false)}
                                className={`block py-2.5 font-body text-[15.5px] ${
                                  pathname === link.path ? "text-earth-brown font-bold" : "text-charcoal/80"
                                }`}
                              >
                                {link.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  ) : (
                    <Link
                      href={group.path}
                      onClick={() => setIsMenuOpen(false)}
                      className="block py-4 font-body text-[17px] font-medium text-charcoal"
                    >
                      {group.name}
                    </Link>
                  )}
                </li>
              ))}
              {utilityLinks.map((link) => (
                <li key={link.path}>
                  <Link href={link.path} onClick={() => setIsMenuOpen(false)} className="block py-4 font-body text-[17px] font-medium text-charcoal">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/booking"
              onClick={() => setIsMenuOpen(false)}
              className="mt-6 flex h-12 items-center justify-center rounded-full bg-earth-brown font-body text-[16px] font-bold text-ivory"
            >
              Book Now
            </Link>
            <div className="mt-6 flex justify-center gap-2">
              {socialLinks.map(({ name, href, Icon }) => (
                <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name} className="inline-flex w-11 h-11 items-center justify-center rounded-full border border-earth-brown/20 text-earth-brown">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          </nav>
        </div>
      </header>
    </>
  );
};

export default MainNavigation;
