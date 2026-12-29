'use client';

import Image from 'next/image';
import { useState } from 'react';

export default function ProductImageGallery({
  title,
  image,
  images,
  featured,
}: {
  title: string;
  image: string;
  images?: string[];
  featured: boolean;
}) {
  const photos = images?.length ? images : [image];
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectedPhoto = photos[selectedIndex] ?? photos[0];

  return (
    <div className="bg-white">
      <div className="relative h-64">
        <Image
          src={selectedPhoto}
          alt={`${title} photo ${selectedIndex + 1}`}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-contain p-3 transition-transform duration-300 hover:scale-[1.03]"
        />
        {featured && (
          <span className="absolute left-4 top-4 rounded-full bg-cyan-500 px-3 py-1 text-xs font-bold uppercase tracking-wide text-slate-950">
            Featured Product
          </span>
        )}
      </div>
      {photos.length > 1 && (
        <div className="flex gap-2 overflow-x-auto border-t border-slate-200 bg-slate-100 p-2">
          {photos.map((photo, index) => (
            <button
              key={`${photo}-${index}`}
              aria-label={`Show ${title} photo ${index + 1}`}
              aria-pressed={selectedIndex === index}
              className={`relative h-14 w-16 shrink-0 overflow-hidden rounded border-2 bg-white ${
                selectedIndex === index ? 'border-cyan-500' : 'border-transparent hover:border-cyan-300'
              }`}
              onClick={() => setSelectedIndex(index)}
              type="button"
            >
              <Image
                src={photo}
                alt=""
                fill
                sizes="64px"
                className="object-contain p-1"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
