import * as SliderPrimitive from '@radix-ui/react-slider';

interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onValueChange: (value: number) => void;
  ariaLabel?: string;
  className?: string;
}

export function Slider({
  value,
  min,
  max,
  step,
  onValueChange,
  ariaLabel,
  className,
}: SliderProps) {
  return (
    <SliderPrimitive.Root
      value={[value]}
      min={min}
      max={max}
      step={step}
      onValueChange={(vals) => {
        const v = vals[0];
        if (v !== undefined) onValueChange(v);
      }}
      aria-label={ariaLabel}
      className={`relative flex items-center select-none touch-none h-5 ${className ?? 'flex-1 min-w-0'}`}
    >
      <SliderPrimitive.Track className="relative grow h-1 rounded-full bg-border overflow-hidden">
        <SliderPrimitive.Range className="absolute h-full bg-accent" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb className="block w-3.5 h-3.5 rounded-full bg-panel border-2 border-accent shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-accent/40" />
    </SliderPrimitive.Root>
  );
}
