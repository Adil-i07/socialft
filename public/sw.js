// ใช้แสดงการแจ้งเตือน (Android Chrome ไม่ยอมให้ใช้ new Notification()) และเปิดแอปเมื่อกด
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows[0];
      if (!open) return self.clients.openWindow("/notifications");
      await open.focus();
      // navigate() ใช้ได้เฉพาะหน้าที่ service worker ควบคุมอยู่
      return open.navigate("/notifications").catch(() => self.clients.openWindow("/notifications"));
    })(),
  );
});
