import { useState } from 'react';
import { Building2 } from 'lucide-react';

interface LodgeImageProps {
  src?: string;
  alt: string;
  className?: string;
}

export function LodgeImage({ src, alt, className = '' }: LodgeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EFE9DF] to-[#DFD5C5] dark:from-[#23201B] dark:to-[#171512] text-[#7A6A53] dark:text-[#B8A990] p-4 text-center ${className}`}
      >
        <Building2 className="w-8 h-8 mb-2 opacity-70" />
        <span className="text-xs font-medium">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover object-center ${className}`}
    />
  );
}
