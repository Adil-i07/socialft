import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { toast } from "sonner";
import { Search, ArrowLeft, BookOpen, Link2, FileText, Printer, User, Clock, Users, Megaphone } from "lucide-react";

import { ArticleEditor } from "@/components/ArticleEditor";
import { DeleteArticle } from "@/components/DeleteArticle";
import { ImageZoom } from "@/components/ImageZoom";
import { ArticleBody } from "@/components/ArticleBody";
import { AppShell } from "@/components/AppShell";
import { RichHtml } from "@/components/RichHtml";
import { MediaExtra } from "@/components/MediaExtra";
import { MediaView } from "@/components/MediaView";
import { Button } from "@/components/ui/button";
import { fetchArticleBySlug } from "@/lib/queries";
import { htmlToMarkdown, htmlToText } from "@/lib/sanitize";
import { formatDateTimeFT } from "@/lib/ft-date";

export const Route = createFileRoute("/encyclopedia/$slug")({
  loader: async ({ params }) => {
    const article = await fetchArticleBySlug(params.slug);
    if (!article) throw notFound();
    return { article };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "ไม่พบบทความ — Fā Taek Social" }, { name: "robots", content: "noindex" }],
      };
    }
    const { article } = loaderData;
    const desc = htmlToText(article.content_html).slice(0, 155) || "บทความในสารานุกรมเสรี Fā Taek";
    const title = `${article.title ?? "บทความ"} — สารานุกรมเสรี Fā Taek`;
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: ArticleNotFound,
  component: ArticlePage,
});

function ArticleNotFound() {
  return (
    <AppShell>
      <div className="rounded-3xl border border-dashed border-border p-10 text-center">
        <Search className="mx-auto mb-2 size-6 text-muted-foreground" aria-hidden />
        <p className="text-muted-foreground">ไม่พบบทความนี้ในสารานุกรมเสรี</p>
        <Link
          to="/encyclopedia"
          className="mt-3 inline-flex items-center justify-center gap-1 text-primary-deep hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden />
          กลับไปหน้าสารานุกรม
        </Link>
      </div>
    </AppShell>
  );
}

function download(name: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function ArticlePage() {
  const { article } = Route.useLoaderData();
  const base = article.title ?? "article";

  const share = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("คัดลอกลิงก์บทความแล้ว");
    } catch {
      toast.error("คัดลอกลิงก์ไม่สำเร็จ");
    }
  };

  return (
    <AppShell>
      <article className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-card)] card-motion">
        <div className="no-print flex flex-wrap items-center gap-2">
          <Link
            to="/encyclopedia"
            className="flex items-center gap-1 text-sm text-primary-deep hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden />
            <BookOpen className="size-4" aria-hidden />
            สารานุกรมเสรี
          </Link>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" className="gap-1.5" onClick={() => void share()}>
              <Link2 className="size-4" aria-hidden />
              คัดลอกลิงก์
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="gap-1.5"
              onClick={() =>
                download(`${base}.txt`, `${base}\n\n${htmlToText(article.content_html)}`, "text/plain;charset=utf-8")
              }
            >
              <FileText className="size-4" aria-hidden />
              TXT
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="gap-1.5"
              onClick={() =>
                download(
                  `${base}.md`,
                  `# ${base}\n\n${htmlToMarkdown(article.content_html)}`,
                  "text/markdown;charset=utf-8",
                )
              }
            >
              <FileText className="size-4" aria-hidden />
              Markdown
            </Button>
            <Button size="sm" className="gap-1.5" onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden />
              PDF
            </Button>
          </div>
        </div>

        <header>
          <h1 className="brush text-4xl text-primary-deep">{article.title}</h1>
          <p className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
            <User className="size-3.5" aria-hidden />
            {article.author?.username ?? "ผู้ใช้"}
            <span aria-hidden>·</span>
            <Clock className="size-3.5" aria-hidden />
            {formatDateTimeFT(article.created_at)}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {article.group && (
              <span className="flex items-center gap-1 rounded-full bg-primary/60 px-3 py-1 text-xs font-semibold text-primary-foreground">
                <Users className="size-3.5" aria-hidden />
                กลุ่ม · {article.group.name}
              </span>
            )}
            {article.page && (
              <span className="flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                <Megaphone className="size-3.5" aria-hidden />
                เพจ · {article.page.name}
              </span>
            )}
          </div>
        </header>

        <ArticleBody id={article.id} slug={article.slug ?? ""} html={article.content_html} />
        <ImageZoom><MediaView value={article.media_url} type={article.media_type} /><MediaExtra post={article} /></ImageZoom>
        {article.embed_html && <RichHtml html={article.embed_html} />}
        <ArticleEditor key={article.id} id={article.id} />
        <DeleteArticle key={`del-${article.id}`} id={article.id} authorId={article.author_id} />
      </article>
    </AppShell>
  );
}
