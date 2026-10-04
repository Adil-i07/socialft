// Temporary outage screen: shown until midnight Bangkok time (2026-10-05 00:00 +07:00).
export const OUTAGE_UNTIL = Date.parse("2026-10-05T00:00:00+07:00");

export function isOutageActive() {
  return Date.now() < OUTAGE_UNTIL;
}

export function OutageScreen() {
  const host = typeof window !== "undefined" ? window.location.hostname : "socialft.lovable.app";
  return (
    <div
      style={{ position: "fixed", inset: 0, zIndex: 9999, background: "#fff", color: "#202124", fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" }}
    >
      <div style={{ maxWidth: 600, margin: "14vh auto 0", padding: "0 24px" }}>
        <div style={{ fontSize: 56, lineHeight: 1, marginBottom: 32, color: "#5f6368" }}>☹</div>
        <h1 style={{ fontSize: 24, fontWeight: 500, margin: "0 0 16px" }}>This site can't be reached</h1>
        <p style={{ fontSize: 15, color: "#5f6368", margin: "0 0 12px" }}>
          <strong style={{ color: "#202124" }}>{host}</strong> refused to connect.
        </p>
        <p style={{ fontSize: 15, color: "#5f6368", margin: "0 0 8px" }}>Try:</p>
        <ul style={{ fontSize: 15, color: "#5f6368", margin: "0 0 20px", paddingLeft: 40, listStyle: "disc" }}>
          <li>Checking the connection</li>
          <li>Checking the proxy and the firewall</li>
        </ul>
        <p style={{ fontSize: 12, color: "#5f6368", letterSpacing: 0.5 }}>ERR_CONNECTION_REFUSED</p>
        <button
          onClick={() => location.reload()}
          style={{ marginTop: 28, background: "#1a73e8", color: "#fff", border: 0, borderRadius: 4, padding: "9px 22px", fontSize: 14, cursor: "pointer" }}
        >
          Reload
        </button>
      </div>
    </div>
  );
}
