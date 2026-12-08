/**
 * Card image, rendered only when the admin has turned card images on.
 * Plain <img> (lazy, no optimisation proxy) pointing at TCGplayer's CDN; we
 * never copy or host the artwork ourselves.
 */
export function CardImage({ src, alt, size = 48, enabled }: { src: string | null; alt: string; size?: number; enabled: boolean }) {
  if (!enabled || !src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      width={size}
      height={Math.round(size * 1.4)}
      className="shrink-0 rounded-md border border-border bg-bg object-contain"
      style={{ width: size, height: Math.round(size * 1.4) }}
    />
  );
}

/** Attribution shown wherever card images appear. */
export function CardImageCredit({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;
  return <p className="text-[11px] text-muted">Card images © The Pokémon Company / Nintendo / Creatures / Game Freak, shown via TCGplayer. Used to identify cards; HonshuWheel claims no rights in them.</p>;
}
