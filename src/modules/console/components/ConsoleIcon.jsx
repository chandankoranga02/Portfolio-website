"use client";

export default function ConsoleIcon({
  src,
  alt = "",
  fallbackIcon: FallbackIcon,
  lightBackdrop = false,
  className = "h-6 w-6",
  imgClassName = "",
}) {
  if (!src) {
    return FallbackIcon ? <FallbackIcon className={className} /> : null;
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${
        lightBackdrop ? "rounded-full bg-white p-[2px]" : ""
      } ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        className={`h-full w-full object-contain select-none ${imgClassName}`}
        draggable={false}
      />
    </span>
  );
}
