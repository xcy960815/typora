import * as SwitchPrimitive from '@radix-ui/react-switch';

interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
  id?: string;
}

export function Switch({ checked, onCheckedChange, disabled, ariaLabel, id }: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={ariaLabel}
      id={id}
      className="inline-flex items-center w-[34px] h-[19px] p-0.5 rounded-full bg-border transition-colors shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-accent/40 data-[state=checked]:bg-accent disabled:opacity-50 disabled:cursor-default"
    >
      <SwitchPrimitive.Thumb className="block w-[15px] h-[15px] rounded-full bg-white shadow-xs transition-transform data-[state=checked]:translate-x-[15px]" />
    </SwitchPrimitive.Root>
  );
}
