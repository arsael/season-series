import { useState } from "react";
import { Clapperboard } from "lucide-react";

export function Poster({ show, className = "" }) {
  const [failed, setFailed] = useState(false);
  return (
    <div
      className={`poster ${className}`}
      style={{ "--poster-hue": `${(show.id * 37) % 360}deg` }}
    >
      {!failed && (
        <img
          src={`/posters/${show.id}.jpg`}
          alt={`Постер сериала «${show.title}»`}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
      <div className="poster-fallback" aria-hidden="true">
        <Clapperboard size={38} />
        <span>{show.original_title}</span>
      </div>
    </div>
  );
}
