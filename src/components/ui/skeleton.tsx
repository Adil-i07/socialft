import { useCallback, useEffect, useState, type ComponentProps, type Ref } from "react";

import { cn } from "@/lib/utils";

/** แท่ง skeleton พร้อมชิมเมอร์ (สีอยู่ใน styles.css) */
function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("skeleton-bone rounded-md", className)} {...props} />;
}

/** จำว่า src ไหนโหลดเสร็จ (หรือพัง) แล้ว · เปลี่ยน src = เริ่ม skeleton ใหม่ */
function useLoaded<T extends HTMLElement>(
  src: string | undefined,
  isReady: (el: T) => boolean,
  ref?: Ref<T>,
) {
  const [el, setEl] = useState<T | null>(null);
  const [done, setDone] = useState<string | undefined>();

  const setRef = useCallback(
    (node: T | null) => {
      setEl(node);
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  // สื่อที่อยู่ใน cache หรือโหลดเสร็จก่อน hydrate จะไม่ยิง event อีก จึงต้องเช็กเอง
  useEffect(() => {
    if (el && isReady(el)) setDone(src);
  }, [el, src, isReady]);

  return { setRef, loading: done !== src, finish: () => setDone(src) };
}

const imageReady = (el: HTMLImageElement) => el.complete;
const videoReady = (el: HTMLVideoElement) => el.readyState >= 1;

// pointer-events-auto: ยังกดได้ระหว่างโหลด (skeleton-bone ปิดการกดไว้)
const LOADING = "skeleton-bone pointer-events-auto";

type MediaExtra = {
  /** คลาสเฉพาะตอนโหลด ใช้จองพื้นที่ให้สื่อที่ยังไม่รู้ขนาด */
  loadingClassName?: string;
};

function SkeletonImage({
  className,
  loadingClassName,
  onLoad,
  onError,
  ref,
  src,
  ...props
}: ComponentProps<"img"> & MediaExtra) {
  const { setRef, loading, finish } = useLoaded(src as string | undefined, imageReady, ref);
  return (
    <img
      {...props}
      ref={setRef}
      src={src}
      aria-busy={loading || undefined}
      className={cn(className, loading && LOADING, loading && loadingClassName)}
      onLoad={(e) => {
        finish();
        onLoad?.(e);
      }}
      onError={(e) => {
        finish();
        onError?.(e);
      }}
    />
  );
}

function SkeletonVideo({
  className,
  loadingClassName,
  onLoadedMetadata,
  onError,
  ref,
  src,
  poster,
  ...props
}: ComponentProps<"video"> & MediaExtra) {
  const { setRef, loading, finish } = useLoaded(src as string | undefined, videoReady, ref);
  const busy = loading && !poster;
  return (
    <video
      {...props}
      ref={setRef}
      src={src}
      poster={poster}
      aria-busy={busy || undefined}
      className={cn(className, busy && LOADING, busy && loadingClassName)}
      onLoadedMetadata={(e) => {
        finish();
        onLoadedMetadata?.(e);
      }}
      onError={(e) => {
        finish();
        onError?.(e);
      }}
    />
  );
}

export { Skeleton, SkeletonImage, SkeletonVideo };
