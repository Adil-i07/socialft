const KEY = "fatak.browserNotify";

export function browserNotifySupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

/** ผู้ใช้เปิดไว้ในแอป และเบราว์เซอร์อนุญาตแล้วหรือไม่ */
export function browserNotifyEnabled() {
  if (!browserNotifySupported()) return false;
  try {
    return localStorage.getItem(KEY) === "1" && Notification.permission === "granted";
  } catch {
    return false;
  }
}

/** ขอสิทธิ์และเปิดการแจ้งเตือน (ต้องเรียกจากการกดปุ่มของผู้ใช้) */
export async function enableBrowserNotify(): Promise<"granted" | "denied" | "default" | "unsupported"> {
  if (!browserNotifySupported()) return "unsupported";
  const perm = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
  try {
    localStorage.setItem(KEY, perm === "granted" ? "1" : "0");
  } catch {
    /* ignore */
  }
  return perm;
}

export function disableBrowserNotify() {
  try {
    localStorage.setItem(KEY, "0");
  } catch {
    /* ignore */
  }
}

export function showBrowserNotification(message: string) {
  if (!browserNotifyEnabled()) return;
  const n = new Notification("Fā Taek Social", { body: message, tag: "fatak-notif" });
  n.onclick = () => {
    window.focus();
    window.location.assign("/notifications");
    n.close();
  };
}
