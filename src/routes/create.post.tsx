import { createFileRoute } from "@tanstack/react-router";

import { CreatePage } from "@/components/CreatePage";

export const Route = createFileRoute("/create/post")({
  head: () => ({
    meta: [
      { title: "สร้างโพสต์ใหม่ — Fā Taek Social" },
      { name: "description", content: "เขียนข้อความ แนบภาพหรือวิดีโอ หรือใส่ HTML embed" },
    ],
  }),
  component: CreatePostPage,
});

function CreatePostPage() {
  return <CreatePage />;
}
