import React, { useState } from 'react';

interface TrackArtworkProps {
  artworkUrl?: string;
  title: string;
  coverGradient: string;
  coverEmoji: string;
  className?: string;
  overlay?: React.ReactNode;
}

export const TrackArtwork: React.FC<TrackArtworkProps> = ({
  artworkUrl,
  title,
  coverGradient,
  coverEmoji,
  className = 'w-12 h-12 rounded-xl',
  overlay,
}) => {
  const [failed, setFailed] = useState(false);

  if (artworkUrl && !failed) {
    return (
      <div className={`relative overflow-hidden shrink-0 shadow-lg ${className}`}>
        <img
          src={artworkUrl}
          alt={title}
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
        {overlay}
      </div>
    );
  }

  return (
    <div
      className={`relative bg-gradient-to-br ${coverGradient} flex items-center justify-center text-xl shrink-0 shadow-lg ${className}`}
    >
      {overlay || coverEmoji}
    </div>
  );
};
