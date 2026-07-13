'use client';

import * as AlertDialog from '@radix-ui/react-alert-dialog';
import { HiExclamation } from 'react-icons/hi';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  variant?: 'danger' | 'warning';
}

export default function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel = 'Confirm', cancelLabel = 'Cancel', onConfirm, variant = 'danger' }: ConfirmDialogProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className='fixed inset-0 z-60 bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0' />
        <AlertDialog.Content className='fixed left-1/2 top-1/2 z-60 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-admin-border-subtle bg-admin-surface text-admin-text-primary shadow-2xl p-6 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] duration-200'>
          <div className='flex flex-col items-center text-center gap-4'>
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${variant === 'danger' ? 'bg-admin-accent-danger/10' : 'bg-yellow-500/10'}`}>
              <HiExclamation size={24} className={variant === 'danger' ? 'text-admin-accent-danger' : 'text-yellow-400'} />
            </div>

            <div>
              <AlertDialog.Title className='text-base font-semibold text-admin-text-primary'>{title}</AlertDialog.Title>
              <AlertDialog.Description className='mt-1.5 text-sm text-admin-text-muted leading-relaxed'>{description}</AlertDialog.Description>
            </div>

            <div className='flex gap-3 w-full mt-1'>
              <AlertDialog.Cancel asChild>
                <button className='flex-1 px-4 py-2.5 text-sm font-medium rounded-xl border border-admin-border-subtle bg-admin-surface-2 text-admin-text-secondary hover:text-admin-text-primary hover:bg-admin-surface transition-colors'>
                  {cancelLabel}
                </button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <button
                  onClick={onConfirm}
                  className={`flex-1 px-4 py-2.5 text-sm font-semibold rounded-xl text-white transition-colors ${
                    variant === 'danger' ? 'bg-admin-accent-danger hover:bg-red-700' : 'bg-yellow-500 hover:bg-yellow-600'
                  }`}
                >
                  {confirmLabel}
                </button>
              </AlertDialog.Action>
            </div>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
