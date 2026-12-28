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

/** เครื่องนี้เคยเปิด/ปิดการแจ้งเตือน หรือเบราว์เซอร์ตัดสินสิทธิ์ไปแล้วว่าบล็อก */
export function browserNotifyAsked() {
  if (Notification.permission === "denied") return true;
  try {
    const saved = localStorage.getItem(KEY);
    // "0" ขณะที่ยังไม่เคยอนุญาต = ยังไม่สำเร็จสักครั้ง ให้ถามอีก
    return saved === "1" || (saved === "0" && Notification.permission === "granted");
  } catch {
    return true;
  }
}

export async function showBrowserNotification(message: string, id = "fatak-notif") {
  if (!browserNotifyEnabled()) return;
  const options: NotificationOptions = { body: message, tag: id, icon: "/favicon.png" };
  try {
    if ("serviceWorker" in navigator) {
      await navigator.serviceWorker.register("/sw.js");
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification("Fā Taek Social", options);
      return;
    }
  } catch {
    /* ใช้วิธีสำรองด้านล่าง */
  }
  try {
    const n = new Notification("Fā Taek Social", options);
    n.onclick = () => {
      window.focus();
      window.location.assign("/notifications");
      n.close();
    };
  } catch {
    /* เบราว์เซอร์ไม่รองรับ */
  }
}
