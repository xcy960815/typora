import * as Dialog from '@radix-ui/react-dialog';
import type { ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  visuallyHiddenTitle?: boolean;
  align?: 'center' | 'top';
  contentClassName?: string;
  children: ReactNode;
}

export function Modal({
  open,
  onOpenChange,
  title,
  visuallyHiddenTitle,
  align = 'center',
  contentClassName,
  children,
}: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/32 print:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          className={`${
            align === 'top'
              ? 'fixed top-[12vh] left-1/2 -translate-x-1/2 z-[61]'
              : 'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[61]'
          } bg-panel border border-border rounded-[10px] shadow-panel outline-none print:hidden ${contentClassName ?? ''}`}
        >
          <Dialog.Title
            className={visuallyHiddenTitle ? 'sr-only' : 'm-0 text-[15px] font-semibold'}
          >
            {title}
          </Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
