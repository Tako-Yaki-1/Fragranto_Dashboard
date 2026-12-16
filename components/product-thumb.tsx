/** Small read-only perfume photo for collapsed cards. */
export function ProductThumb({
  productId,
  productName,
  hasImage,
  imageVersion,
  className = "size-14",
}: {
  productId: number;
  productName: string;
  hasImage: boolean;
  imageVersion: string | null;
  className?: string;
}) {
  if (!hasImage) {
    return (
      <div
        aria-hidden
        className={`flex shrink-0 items-center justify-center rounded-xl border border-dashed border-line text-muted ${className}`}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="size-5">
          <path d="M4 8h3l1.5-2h7L17 8h3v11H4Z" strokeLinejoin="round" />
          <circle cx="12" cy="13" r="3" />
        </svg>
      </div>
    );
  }

  return (
    <span className={`block shrink-0 overflow-hidden rounded-xl border border-line ${className}`}>
      <img
        src={`/products/${productId}/image?v=${encodeURIComponent(imageVersion ?? "")}`}
        width={64}
        height={64}
        alt={productName}
        className="h-full w-full object-cover"
      />
    </span>
  );
}
