// src/components/MainNavigation.js
"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Phone, ChevronDown } from "lucide-react";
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
  phone,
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
  { name: "WhatsApp", href: `https://wa.me/${phone}`, Icon: FaWhatsapp },
];

const isNavActive = (pathname, itemPath) => {
  if (itemPath === "/") return pathname === "/";
  return pathname.startsWith(itemPath);
};

const MainNavigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState(null);
  const pathname = usePathname();

  useEffect(() => {
    setIsMenuOpen(false);
    setOpenGroup(null);
  }, [pathname]);

  if (isLandingRoute(pathname)) return null;

  return (
    <>
      {/* Top Info Bar - normal flow, so it scrolls away with the page. It is a
          sibling of the sticky nav rather than its child: a sticky element is
          confined to its parent's box, so nesting both inside one wrapper
          would stop the nav sticking as soon as that wrapper scrolled past. */}
      <div className="hidden lg:block bg-primary-gray2 text-white py-1 px-4">
        <div className="max-w-6xl mx-auto px-4 lg:px-8 w-full flex justify-between items-center text-sm">
          <div className="flex items-center space-x-4">
            <a
              href={`tel:+${phone}`}
              className="flex items-center hover:text-warm-beige"
            >
              <Phone className="w-4 h-4 mr-1" />
              <span>+{phone}</span>
            </a>
            <a
              href={`mailto:${gmail}`}
              aria-label="send us a message on this email"
              className="hover:text-warm-beige"
            >
              {gmail}
            </a>
          </div>
          <div className="flex items-center space-x-1">
            {socialLinks.map(({ name, href, Icon }) => (
              <a
                key={name}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={name}
                title={name}
                className="inline-flex items-center justify-center w-9 h-9 text-[#E0D1BC] hover:text-white transition-colors"
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Main Navbar - stays visible while scrolling */}
      <header className="sticky top-0 z-50 w-full bg-primary-gray shadow-lg">
        <div className="max-w-6xl mx-auto px-4 lg:px-8 w-full py-3 flex justify-between items-center relative">
          {/* Logo */}
          <Link href="/" className="flex min-w-0 items-center space-x-2 min-[400px]:space-x-3 z-20">
            {/* Height is set explicitly to match the two-line text block's
                height, with width left to follow the SVG's own aspect ratio
                (no fixed width) — a fixed-width box was under-filling
                vertically next to the brand name/tagline stack. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://pub-ec3822a2d8d6482db36eb9dadc028ea6.r2.dev/logo/Madhuban_Logo_tight_crop.svg"
              alt="Madhuban Eco Retreat"
              className="object-contain h-12 min-[400px]:h-14 md:h-16 w-auto shrink-0"
            />
            <div className="flex min-w-0 flex-col justify-center">
              <div className="font-primary tracking-wide text-base min-[400px]:text-xl md:text-2xl font-bold text-earth-brown leading-tight whitespace-nowrap">
                Madhuban Eco Retreat
              </div>
              <p className="font-primary tracking-wider text-[10px] min-[400px]:text-xs md:text-sm text-earth-brown leading-tight whitespace-nowrap">
                Ratapani Tiger Reserve, Bhopal
              </p>
            </div>
          </Link>

          {/* Mobile Menu Toggle Button */}
          <button
            className="xl:hidden z-20 inline-flex items-center justify-center w-11 h-11 -mr-2"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle menu"
          >
            {isMenuOpen ? (
              <X className="w-6 h-6 text-earth-brown" />
            ) : (
              <Menu className="w-6 h-6 text-earth-brown" />
            )}
          </button>

          {/* Desktop Navigation */}
          <nav aria-label="Main" className="hidden xl:flex xl:justify-center xl:flex-1 xl:mx-2 items-center">
            {navGroups.map((group) => {
              const active =
                isNavActive(pathname, group.path) ||
                (group.links || []).some((l) => isNavActive(pathname, l.path));
              const underline = `after:content-[''] after:absolute after:w-[calc(100%-1.5rem)] ${
                active ? "after:scale-x-100" : "after:scale-x-0"
              } after:h-[2px] after:bottom-0 after:left-3 after:bg-[rgb(120,100,60)] after:origin-bottom-right after:transition-transform after:duration-300 hover:after:scale-x-100 hover:after:origin-bottom-left`;
              const base =
                "relative inline-flex items-center gap-1 px-3 py-2 text-base font-medium font-primary text-[rgb(120,100,60)] tracking-wide whitespace-nowrap";
              if (!group.links) {
                return (
                  <Link key={group.name} href={group.path} className={`${base} ${underline}`}>
                    {group.name}
                  </Link>
                );
              }
              // Opens on hover and on keyboard focus, so it stays reachable
              // without a pointer. The group label itself links to its hub page.
              return (
                <div key={group.name} className="relative group">
                  <Link href={group.path} aria-haspopup="true" className={`${base} ${underline}`}>
                    {group.name}
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <div className="absolute left-0 top-full pt-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-opacity duration-200">
                    <ul className="bg-white rounded-2xl shadow-lg py-2 w-64">
                      {group.links.map((link) => (
                        <li key={link.path + link.name}>
                          <Link
                            href={link.path}
                            className="block px-4 py-2 text-base font-medium font-primary text-earth-brown hover:bg-earth-brown/10 tracking-wide"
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

          {/* Book Now Button - Desktop */}
          <Link
            href="/booking"
            className="hidden xl:inline-flex items-center justify-center rounded-full px-7 py-3 font-primary text-base font-medium text-warm-beige bg-earth-brown hover:bg-[rgb(132,116,85)] transition-colors whitespace-nowrap"
          >
            Book Now
          </Link>

          {/* Mobile Menu */}
          <div
            className={`fixed inset-0 z-40 bg-white transform transition-[transform,visibility] duration-300 ease-in-out min-h-screen pt-20 px-6 ${
              isMenuOpen ? "translate-x-0 visible" : "translate-x-full invisible"
            }`}
            aria-hidden={!isMenuOpen}
          >
            {/* Close Button */}
            <button
              onClick={() => setIsMenuOpen(false)}
              className="absolute top-4 right-4 inline-flex items-center justify-center w-11 h-11 text-earth-brown hover:text-earth-brown"
              aria-label="Close menu"
            >
              <X className="w-6 h-6" />
            </button>

            <nav aria-label="Main" className="flex flex-col space-y-4 overflow-y-auto max-h-[calc(100vh-6rem)] pb-8">
              <ul className="border-l-3 border-l-[rgb(110,97,70)]">
                <li>
                  <Link
                    href="/"
                    onClick={() => setIsMenuOpen(false)}
                    className={`block text-lg px-4 py-3 p-text border-b-1 border-b-gray-200 ml-4 ${
                      pathname === "/" ? "text-white bg-primary-gray2 rounded-lg" : "text-charcoal"
                    }`}
                  >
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
                          className="w-[calc(100%-1rem)] flex justify-between items-center text-left text-lg px-4 py-3 p-text border-b-1 border-b-gray-200 ml-4 text-charcoal"
                        >
                          {group.name}
                          <ChevronDown
                            className={`w-5 h-5 transition-transform ${openGroup === group.name ? "rotate-180" : ""}`}
                            aria-hidden="true"
                          />
                        </button>
                        {openGroup === group.name && (
                          <ul className="ml-8 py-1">
                            {group.links.map((link) => (
                              <li key={link.path + link.name}>
                                <Link
                                  href={link.path}
                                  onClick={() => setIsMenuOpen(false)}
                                  className={`block px-4 py-2.5 text-base ${
                                    pathname === link.path ? "text-earth-brown font-bold" : "text-charcoal"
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
                        className={`block text-lg px-4 py-3 p-text border-b-1 border-b-gray-200 ml-4 ${
                          pathname === group.path ? "text-white bg-primary-gray2 rounded-lg" : "text-charcoal"
                        }`}
                      >
                        {group.name}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>

              {/* Book Now Button - Mobile */}
              <Link
                href="/booking"
                onClick={() => setIsMenuOpen(false)}
                className="mt-6 w-full py-3 text-center rounded-full font-semibold  text-warm-beige bg-earth-brown hover:bg-[rgb(132,116,85)] transition"
              >
                Book Now
              </Link>
            </nav>
          </div>
        </div>
      </header>
    </>
  );
};

export default MainNavigation;
