"use client";
import { useEffect, useState } from "react";
import Image from "@/common-components/smooth-image/SmoothImage";

/**
 * Full-bleed hero background that paints a still photo first and only adds
 * the looping video where it is cheap to do so.
 *
 * The photo is the LCP element and renders on the server, so the hero is
 * never a black box while a multi-megabyte MP4 downloads. The video is
 * mounted after the page has loaded, and only on screens 768px and wider,
 * when the visitor has not asked for reduced motion or data saving.
 * On phones the still photo is the hero.
 *
 * Pass `video={null}` (or leave it out) for heroes whose source file is too
 * heavy to stream until a compressed loop is uploaded.
 */
export default function HeroVideo({ poster, posterAlt, video, className = "", children }) {
  const [showVideo, setShowVideo] = useState(false);

  useEffect(() => {
    if (!video) return;
    const wide = window.matchMedia("(min-width: 768px)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = navigator.connection?.saveData === true;
    if (!wide || calm || saveData) return;

    const start = () => setShowVideo(true);
    if (document.readyState === "complete") {
      start();
      return;
    }
    window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, [video]);

  return (
    <div className={`absolute inset-0 ${className}`}>
      <Image src={poster} alt={posterAlt} fill priority quality={90} sizes="100vw" className="object-cover" />
      {showVideo && (
        <video
          className="absolute inset-0 w-full h-full object-cover animate-[fadeIn_0.8s_ease-out]"
          src={video}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
        />
      )}
      {children}
    </div>
  );
}
