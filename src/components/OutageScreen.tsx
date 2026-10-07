import { useEffect, useState, type ReactNode } from "react";
import { Check, X } from "lucide-react";

// Temporary outage screen: classic Cloudflare "Error 504 Gateway Timeout" page.
// Shown until midnight Bangkok time (2026-10-05 00:00 +07:00).
export const OUTAGE_UNTIL = Date.parse("2026-10-05T00:00:00+07:00");

export function isOutageActive() {
  return Date.now() < OUTAGE_UNTIL;
}

const INK = "#404040";
const MID = "#808080";
const SOFT = "#a6a6a6";
const GREEN = "#82b341";
const RED = "#bd2426";
const LINK = "#0088cc";
const BAND = "#f9f9f9";
const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function clockUtc(d: Date) {
  return (
    `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ` +
    `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} UTC`
  );
}

/** Classic 16-hex-char Cloudflare ray id. */
function newRayId() {
  let s = "";
  while (s.length < 16) s += Math.random().toString(16).slice(2);
  return s.slice(0, 16);
}

function StatusDot({ ok }: { ok: boolean }) {
  return (
    <div
      style={{
        position: "absolute",
        right: 6,
        bottom: -2,
        width: 22,
        height: 22,
        borderRadius: "50%",
        background: ok ? GREEN : RED,
        color: "#fff",
        fontSize: 12,
        fontWeight: 700,
        lineHeight: "22px",
        textAlign: "center",
        border: `2px solid ${BAND}`,
      }}
    >
      {ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}
    </div>
  );
}

function BrowserIcon() {
  return (
    <div style={{ width: 46, height: 34, border: `2px solid ${SOFT}`, borderRadius: 3, background: "#fff" }}>
      <div style={{ height: 8, background: SOFT }} />
      <div style={{ padding: "4px 5px", display: "flex", flexDirection: "column", gap: 3 }}>
        <div style={{ height: 3, background: SOFT, opacity: 0.5, borderRadius: 2 }} />
        <div style={{ height: 3, width: "70%", background: SOFT, opacity: 0.5, borderRadius: 2 }} />
      </div>
    </div>
  );
}

function CloudIcon() {
  return (
    <div style={{ position: "relative", width: 54, height: 32 }}>
      <div style={{ position: "absolute", left: 13, top: 0, width: 27, height: 27, borderRadius: "50%", background: SOFT }} />
      <div style={{ position: "absolute", left: 0, top: 9, width: 21, height: 21, borderRadius: "50%", background: SOFT }} />
      <div style={{ position: "absolute", right: 0, top: 11, width: 19, height: 19, borderRadius: "50%", background: SOFT }} />
      <div style={{ position: "absolute", left: 5, bottom: 0, width: 44, height: 12, borderRadius: 6, background: SOFT }} />
    </div>
  );
}

function ServerIcon() {
  return (
    <div
      style={{
        width: 38,
        height: 40,
        border: `2px solid ${SOFT}`,
        borderRadius: 3,
        background: "#fff",
        padding: 4,
        display: "flex",
        flexDirection: "column",
        gap: 4,
      }}
    >
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ flex: 1, borderRadius: 2, background: SOFT, opacity: 0.35 }} />
      ))}
    </div>
  );
}

function Arrow({ vertical }: { vertical?: boolean }) {
  if (vertical) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
        <div style={{ width: 0, height: 0, borderLeft: "5px solid transparent", borderRight: "5px solid transparent", borderBottom: `7px solid ${SOFT}` }} />
        <div style={{ width: 2, height: 24, background: SOFT }} />
        <div style={{ width: 0, height: 0, borderLeft: "5px solid transparent", borderRight: "5px solid transparent", borderTop: `7px solid ${SOFT}` }} />
      </div>
    );
  }
  return (
    <div style={{ display: "flex", alignItems: "center", marginTop: -26 }}>
      <div style={{ width: 0, height: 0, borderTop: "5px solid transparent", borderBottom: "5px solid transparent", borderRight: `7px solid ${SOFT}` }} />
      <div style={{ height: 2, width: 34, background: SOFT }} />
      <div style={{ width: 0, height: 0, borderTop: "5px solid transparent", borderBottom: "5px solid transparent", borderLeft: `7px solid ${SOFT}` }} />
    </div>
  );
}

/** Below ~560px the three nodes cannot sit side by side, so stack them. */
function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 560px)");
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return narrow;
}

function Node({
  icon,
  name,
  role,
  status,
  ok,
}: {
  icon: ReactNode;
  name: string;
  role: string;
  status: string;
  ok: boolean;
}) {
  return (
    <div style={{ width: 130, textAlign: "center" }}>
      <div style={{ position: "relative", height: 46, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {icon}
        <StatusDot ok={ok} />
      </div>
      <div style={{ marginTop: 10, fontSize: 14, color: INK }}>{name}</div>
      <div style={{ fontSize: 11, color: "#b3b3b3", marginTop: 2 }}>{role}</div>
      <div style={{ fontSize: 11, color: ok ? GREEN : RED, marginTop: 2 }}>{status}</div>
    </div>
  );
}

function Linkish({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <a
      href="#"
      onClick={(e) => {
        e.preventDefault();
        onClick?.();
      }}
      style={{ color: LINK, textDecoration: "none" }}
    >
      {children}
    </a>
  );
}

export function OutageScreen() {
  const host = typeof window !== "undefined" ? window.location.hostname : "socialft.lovable.app";
  const [stamp, setStamp] = useState<{ ray: string; time: string } | null>(null);
  const [bannerHidden, setBannerHidden] = useState(false);
  const narrow = useNarrow();

  useEffect(() => {
    // The app's grayscale theme filter lives on <html>; drop it so the
    // green/red status dots and the green button render in colour.
    const html = document.documentElement;
    const previous = html.style.filter;
    html.style.filter = "none";
    setStamp({ ray: newRayId(), time: clockUtc(new Date()) });
    return () => {
      html.style.filter = previous;
    };
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        overflowY: "auto",
        background: "#fff",
        color: INK,
        fontFamily: FONT,
        WebkitFontSmoothing: "antialiased",
      }}
    >
      {/* Always Online™ banner */}
      {!bannerHidden && (
        <div
          style={{
            background: "#f2f2f2",
            borderBottom: "1px solid #d1d1d1",
            padding: "10px 18px",
            display: "flex",
            alignItems: "center",
            gap: 14,
            flexWrap: "wrap",
          }}
        >
          <button
            onClick={() => location.reload()}
            style={{
              margin: 0,
              padding: "7px 14px",
              fontSize: 12,
              fontWeight: 700,
              color: "#fff",
              fontFamily: FONT,
              background: "linear-gradient(180deg, #7bb31a, #628e15)",
              border: "1px solid #4f7311",
              borderRadius: 4,
              cursor: "pointer",
              boxShadow: "0 1px 0 rgba(0,0,0,0.12) inset",
              whiteSpace: "nowrap",
            }}
          >
            Retry for a live version
          </button>
          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.6, color: INK, flex: "1 1 320px" }}>
            This page (<Linkish>{host}</Linkish>) is currently offline. However, because the site uses Cloudflare's
            Always Online™ technology you can continue to surf a snapshot of the site. We will keep checking in the
            background and, as soon as the site comes back, you will automatically be served the live version. Always
            Online™ is powered by <Linkish>Cloudflare</Linkish> | <Linkish onClick={() => setBannerHidden(true)}>Hide this Alert</Linkish>
          </p>
        </div>
      )}

      {/* Header */}
      <div style={{ textAlign: "center", padding: "38px 16px 30px" }}>
        <div style={{ fontSize: 42, fontWeight: 300, letterSpacing: 1, color: INK }}>Error 504</div>
        <div
          style={{
            marginTop: 8,
            fontFamily: '"Courier New", Courier, monospace',
            fontSize: 11,
            color: MID,
            minHeight: 14,
          }}
        >
          {stamp ? `Ray ID: ${stamp.ray} • ${stamp.time}` : "Ray ID: • "}
        </div>
        <div style={{ marginTop: 12, fontSize: 20, fontWeight: 300, color: "#999" }}>Gateway timeout</div>
      </div>

      {/* Connection status diagram */}
      <div style={{ background: BAND, borderTop: "1px solid #ececec", borderBottom: "1px solid #ececec", padding: "30px 16px 44px", position: "relative" }}>
        <div
          style={{
            display: "flex",
            flexDirection: narrow ? "column" : "row",
            justifyContent: "center",
            alignItems: narrow ? "center" : "flex-start",
            gap: narrow ? 4 : 14,
          }}
        >
          <Node icon={<BrowserIcon />} name="You" role="Browser" status="Working" ok />
          <Arrow vertical={narrow} />
          <Node icon={<CloudIcon />} name="Phoenix" role="Cloudflare" status="Working" ok />
          <Arrow vertical={narrow} />
          <Node icon={<ServerIcon />} name={host} role="Host" status="Error" ok={false} />
        </div>
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 0,
            transform: "translateX(-50%)",
            width: 0,
            height: 0,
            borderLeft: "14px solid transparent",
            borderRight: "14px solid transparent",
            borderBottom: "14px solid #fff",
          }}
        />
      </div>

      {/* Explanation */}
      <div style={{ maxWidth: 780, margin: "0 auto", padding: "34px 24px 48px", display: "flex", gap: 56, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 260px" }}>
          <h2 style={{ fontSize: 16, fontWeight: 400, color: INK, margin: "0 0 8px" }}>What happened?</h2>
          <p style={{ fontSize: 13, lineHeight: 1.7, color: MID, margin: 0 }}>
            The web server reported a bad gateway error.
          </p>
        </div>
        <div style={{ flex: "1 1 260px" }}>
          <h2 style={{ fontSize: 16, fontWeight: 400, color: INK, margin: "0 0 8px" }}>What can I do?</h2>
          <p style={{ fontSize: 13, lineHeight: 1.7, color: MID, margin: 0 }}>Please try again in a few minutes.</p>
        </div>
      </div>
    </div>
  );
}
