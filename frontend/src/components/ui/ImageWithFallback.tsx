"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";
import { getSeededProductImage } from "@/src/path/product_image_path";

interface ImageWithFallbackProps extends Omit<ImageProps, "src"> {
  src: string;
  fallbackSrc?: string;
}

function isSvgPlaceholder(src: string) {
  try {
    return new URL(src).hostname === "placehold.co";
  } catch {
    return false;
  }
}

export function ImageWithFallback({
  src,
  alt,
  className = "",
  fallbackSrc,
  onError,
  onLoad,
  ...props
}: ImageWithFallbackProps) {
  const resolvedSrc = getSeededProductImage(src);
  const [isLoading, setIsLoading] = useState(Boolean(resolvedSrc));
  const [hasError, setHasError] = useState(!resolvedSrc);
  const [imageSrc, setImageSrc] = useState(resolvedSrc);
  const previousSrc = useRef(src);

  useEffect(() => {
    if (previousSrc.current === src) return;
    previousSrc.current = src;
    setImageSrc(resolvedSrc);
    setHasError(!resolvedSrc);
    setIsLoading(Boolean(resolvedSrc));
  }, [resolvedSrc, src]);

  return (
    <div className="relative size-full overflow-hidden">
      {(isLoading || hasError) && (
        <div
          aria-label={hasError ? alt : "Loading image"}
          className="absolute inset-0 z-10 animate-pulse bg-gray-300"
        />
      )}
      {!hasError && (
        <Image
          {...props}
          unoptimized={props.unoptimized ?? isSvgPlaceholder(imageSrc)}
          src={imageSrc}
          alt={alt}
          fill
          className={`${className} transition-opacity duration-300 ${isLoading ? "opacity-0" : "opacity-100"}`}
          onLoad={(event) => {
            setIsLoading(false);
            onLoad?.(event);
          }}
          onError={(event) => {
            if (fallbackSrc && imageSrc !== fallbackSrc) {
              setImageSrc(fallbackSrc);
              setIsLoading(true);
            } else {
              setHasError(true);
              setIsLoading(false);
            }
            onError?.(event);
          }}
        />
      )}
    </div>
  );
}
