import Image from "next/image";
import { VMark } from "@/components/Logo";
import type { SitePhoto } from "@/lib/photos";

export function Photo({
  photo,
  className = "",
  sizes = "(min-width: 1024px) 40vw, 100vw",
  priority = false,
}: {
  photo: SitePhoto;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  return (
    <div className={`relative overflow-hidden rounded-3xl bg-panel ${className}`}>
      {photo.src ? (
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center bg-gradient-to-br from-gold/15 via-panel to-charcoal"
          aria-hidden="true"
        >
          <VMark className="h-auto w-1/4 max-w-24 text-gold opacity-60" />
        </div>
      )}
    </div>
  );
}
