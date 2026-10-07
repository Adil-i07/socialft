"use client";

import { useEffect, useState, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";

const STORAGE_KEY = "welcome_banner_hide_until";

export function WelcomeBanner({
  bigImage = "https://blogger.googleusercontent.com/img/a/AVvXsEhV14STiP7_Ok1RzZrdbipYBi0iGz9wpdGENKhjbMY9s5eNrCo5sDba0pi6n_cjtKdIuLM3GEQtHPzuEmjEAwItGZK4W7KZazem8sYGO__6lRRbOmC_msqXExPLUbQn8dmitSd_KorsBGCPPMakmlB6t18Vov3o-t6XfpqdYwQhgprKl3S6RshxQ3nciIpB",
  smallImage = "https://blogger.googleusercontent.com/img/a/AVvXsEjZysf7-mOFXPHhgrZ0bCjA3ab7OLPRfwRR_x5oEldyM7qDXbdAxBnAjTe8c285NyEC1cv5k6aLznnePeuH-RCkO7ARLx24TOIdl7QHnfmumJiaVeygAlhDKlkZZ-Wo1E1Nhz2yZmmDFrnyrUE02-ONpUz2SoI3tClqQ9-w0KCyMDGfWmr_KCawmj8fHmUe",
  profilePath = "/profile/Panrat",
  profileName = "Panrat",
}: {
  bigImage?: string;
  smallImage?: string;
  profilePath?: string;
  profileName?: string;
}) {
  const [show, setShow] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      const hideUntil = Number(window.localStorage.getItem(STORAGE_KEY) || "0");
      if (!hideUntil || Date.now() > hideUntil) {
        setShow(true);
      } else {
        setShow(false);
      }
    } catch (e) {
      setShow(true);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  function hideForMonths(months: number) {
    const ms = months * 30 * 24 * 60 * 60 * 1000; // approx 30 days per month
    try {
      window.localStorage.setItem(STORAGE_KEY, String(Date.now() + ms));
    } catch (e) {
      // ignore
    }
    setShow(false);
  }

  function closeNow() {
    setShow(false);
  }

  function onProfileClick() {
    // Keep banner visible for up to 5s then close
    if (timerRef.current) window.clearTimeout(timerRef.current);
    // Auto close after 5 seconds
    timerRef.current = window.setTimeout(() => setShow(false), 5000);
  }

  if (!show) return null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-4">
      <div className="relative w-full overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
        <img
          src={bigImage}
          alt="Welcome"
          className="w-full max-h-64 object-cover"
          style={{ width: "100%" }}
        />

        {/* small avatar top-right */}
        <Link
          to={profilePath}
          onClick={onProfileClick}
          className="absolute right-4 top-4 flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-sm font-medium shadow-sm hover:opacity-95"
        >
          <img src={smallImage} alt={profileName} className="h-8 w-8 rounded-full object-cover" />
          <span>{profileName}</span>
        </Link>

        {/* close X button top-left */}
        <button
          type="button"
          aria-label="ปิด"
          title="ปิด"
          onClick={closeNow}
          className="absolute left-3 top-3 rounded-full bg-white/80 p-1.5 shadow-sm hover:bg-white"
        >
          <X className="size-3.5" />
        </button>

        {/* left action buttons bottom-left */}
        <div className="absolute left-4 bottom-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => hideForMonths(3)}
            className="rounded-full bg-primary px-3 py-1 text-sm font-medium text-primary-foreground shadow-sm hover:opacity-95"
            title="ไม่แสดงอีก 3 เดือน"
          >
            ไม่แสดงอีก 3 เดือน
          </button>
        </div>
      </div>
    </div>
  );
}
