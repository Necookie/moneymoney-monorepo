import { Toaster as Sonner } from 'sonner';

export function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      // Phones: keep toasts above the bottom tab bar.
      mobileOffset={{ bottom: 'calc(96px + env(safe-area-inset-bottom))' }}
      toastOptions={{
        classNames: {
          toast:
            '!rounded-[22px] !border-0 !bg-ink !px-4 !py-3 !text-canvas !shadow-popover !font-sans',
          title: '!text-[14px] !font-normal',
          description: '!text-on-dark',
          actionButton: '!bg-transparent !text-[14px] !font-semibold !text-canvas',
        },
      }}
    />
  );
}
