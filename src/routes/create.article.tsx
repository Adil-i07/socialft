import { createFileRoute } from "@tanstack/react-router";

import { CreatePage } from "@/components/CreatePage";

export const Route = createFileRoute("/create/article")({
  head: () => ({
    meta: [
      { title: "เขียนบทความสารานุกรม — Fā Taek Social" },
      { name: "description", content: "เขียนบทความหรืออัปโหลด PDF ลงสารานุกรมเสรี" },
    ],
  }),
  component: CreateArticlePage,
});

function CreateArticlePage() {
  return <CreatePage wiki />;
}
