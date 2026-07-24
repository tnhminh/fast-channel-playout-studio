'use client';

import { HelpCircle, Sparkles } from 'lucide-react';
import { useTourStore } from '@/lib/stores/tour-store';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function StartTourButton({
  variant = 'outline',
  size = 'sm',
  className,
  label = 'Start operator tour',
}: {
  variant?: 'outline' | 'default' | 'secondary' | 'ghost';
  size?: 'sm' | 'default' | 'xs';
  className?: string;
  label?: string;
}) {
  const startTour = useTourStore((s) => s.startTour);

  return (
    <Button
      variant={variant}
      size={size}
      className={cn(className)}
      onClick={() => startTour()}
    >
      <Sparkles className="h-3.5 w-3.5" />
      {label}
    </Button>
  );
}

export function HeaderTourButton() {
  const startTour = useTourStore((s) => s.startTour);
  return (
    <button
      type="button"
      onClick={() => startTour()}
      title="Operator tour"
      className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
    >
      <HelpCircle className="h-4 w-4" />
    </button>
  );
}
