import { MediaView } from "@/components/MediaView";

export function MediaExtra({ post }: { post: object }) {
  const list = (post as { media_extra?: { path: string; type: string }[] }).media_extra ?? [];
  return <>{list.map((m) => <MediaView key={m.path} value={m.path} type={m.type} />)}</>;
}
