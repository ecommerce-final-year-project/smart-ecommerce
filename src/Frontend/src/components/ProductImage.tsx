import { useState } from "react";
import { Package } from "lucide-react";

interface ProductImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  iconClassName?: string;
}

export function ProductImage({
  src,
  alt,
  className = "h-full w-full object-contain",
  iconClassName = "h-12 w-12 text-gray-300",
}: ProductImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-gray-400">
        <Package className={iconClassName} strokeWidth={1.4} />
        <span className="text-[11px] font-medium text-gray-400">Görsel yok</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
