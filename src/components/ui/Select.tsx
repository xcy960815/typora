import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  disabled?: boolean;
  ariaLabel?: string;
  compact?: boolean;
  triggerClassName?: string;
}

export function Select({
  value,
  onValueChange,
  options,
  disabled,
  ariaLabel,
  compact,
  triggerClassName,
}: SelectProps) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectPrimitive.Trigger
        aria-label={ariaLabel}
        className={`${
          compact
            ? 'inline-flex items-center justify-between gap-1 h-6 max-w-[132px] px-1.5 text-[11.5px] text-muted bg-transparent border border-transparent rounded-[5px] outline-none hover:bg-hover hover:text-fg focus:border-border'
            : 'inline-flex items-center justify-between gap-2 text-[13px] text-fg bg-bg border border-border rounded-md py-[5px] px-2.5 outline-none focus:border-accent disabled:opacity-50 disabled:cursor-default'
        } ${triggerClassName ?? ''}`}
      >
        <span className="truncate">
          <SelectPrimitive.Value />
        </span>
        <SelectPrimitive.Icon className="shrink-0 text-muted">
          <ChevronDown size={compact ? 12 : 14} />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          className="z-[90] min-w-[var(--radix-select-trigger-width)] max-h-[260px] overflow-hidden p-1 bg-panel border border-border rounded-lg shadow-panel print:hidden"
        >
          <SelectPrimitive.Viewport className="max-h-[252px] overflow-y-auto">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={option.value}
                className="relative flex items-center justify-between gap-2 py-[5px] pl-2 pr-6 rounded-[5px] text-[13px] text-fg select-none outline-none cursor-pointer data-[highlighted]:bg-hover data-[state=checked]:text-accent"
              >
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="absolute right-1.5 inline-flex items-center">
                  <Check size={12} />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
