import { ExternalLink, Package } from "lucide-react";
import { SafeImage } from "@/components/profile/SafeImage";
import { PRODUCT_KIND_LABELS, productImageSrc, type ProductCardData } from "@/lib/products";

export function ProductCard({ product, children }: { product: ProductCardData; children?: React.ReactNode }) {
  const image = productImageSrc(product);
  const host = product.url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];

  return (
    <article className="card flex flex-col overflow-hidden">
      <a
        href={product.url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="group flex flex-1 flex-col"
      >
        <div className="relative aspect-[1.91/1] w-full overflow-hidden border-b border-line bg-panel">
          <SafeImage
            src={image || undefined}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            fallback={
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-panel to-charcoal">
                <Package className="h-8 w-8 text-accent/60" />
              </div>
            }
          />
          <span className="absolute top-2 left-2 rounded-full border border-line-strong bg-surface/90 px-2 py-0.5 font-display text-xs font-semibold text-cream backdrop-blur">
            {PRODUCT_KIND_LABELS[product.kind] ?? "Website"}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center gap-2.5">
            <SafeImage
              src={product.logoUrl || undefined}
              alt=""
              width={28}
              height={28}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-7 w-7 shrink-0 rounded-md border border-line bg-cream/5 object-contain"
              fallback={
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line font-display text-xs text-accent">
                  {product.title.charAt(0).toUpperCase()}
                </span>
              }
            />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold text-white group-hover:text-accent">
                {product.title}
              </p>
              <p className="flex items-center gap-1 truncate text-xs text-muted">
                {host}
                <ExternalLink className="h-3 w-3 shrink-0" />
              </p>
            </div>
          </div>
          {product.description && (
            <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted">{product.description}</p>
          )}
        </div>
      </a>
      {children && <div className="border-t border-line px-4 py-3">{children}</div>}
    </article>
  );
}
