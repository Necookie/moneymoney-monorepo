import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  // Disabled is an empty dashed outline, so it can't be mistaken for a real button.
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-button font-semibold transition-colors duration-150 ease-standard disabled:pointer-events-none disabled:border disabled:border-dashed disabled:border-border-strong disabled:bg-transparent disabled:text-muted [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        /** Chartreuse: the one main action of a screen or dialog. */
        primary: 'bg-accent text-accent-ink hover:bg-accent-hover',
        /** Gray, for everything else. */
        secondary: 'bg-soft text-ink hover:bg-border',
        /** The same on a gray panel. */
        'on-soft': 'bg-card text-ink hover:bg-border',
        ghost: 'text-ink hover:bg-soft disabled:border-0',
        link: 'h-auto px-0 text-ink underline underline-offset-4 disabled:border-0',
        /** Only for the button that finally deletes something. */
        destructive: 'bg-negative text-white hover:opacity-90',
      },
      size: {
        sm: 'h-8 px-3.5 text-[12px]',
        md: 'h-10 px-4 text-[14px]',
        lg: 'h-12 px-5 text-[14px]',
        icon: 'size-10',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
);

export interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild, type, ...props }: ButtonProps) {
  if (asChild) {
    return <Slot.Root className={cn(buttonVariants({ variant, size }), className)} {...props} />;
  }
  return (
    <button
      type={type ?? 'button'}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
