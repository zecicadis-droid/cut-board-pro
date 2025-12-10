import { Megaphone } from 'lucide-react';

interface AdBannerProps {
  className?: string;
}

export function AdBanner({ className = '' }: AdBannerProps) {
  return (
    <div className={`ad-banner p-4 ${className}`}>
      <div className="flex items-center justify-center gap-3 text-muted-foreground">
        <Megaphone className="w-5 h-5" />
        <span className="text-sm font-medium">Reklamni prostor</span>
      </div>
    </div>
  );
}