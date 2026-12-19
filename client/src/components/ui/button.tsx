import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Use buttonVariants() on a Link when it should look like a button. */
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md text-[0.9375rem] font-semibold whitespace-nowrap transition duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-60",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[inset_0_-2px_0_rgb(0_0_0/0.18)] hover:brightness-110 active:shadow-none",
        secondary: "bg-secondary text-secondary-foreground hover:brightness-95",
        outline: "border border-current bg-transparent hover:bg-current/10",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        premium: "bg-premium text-premium-foreground hover:brightness-105",
        destructive: "bg-destructive text-destructive-foreground hover:brightness-110",
      },
      size: { default: "h-12 px-6", sm: "h-10 px-4", icon: "size-11" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type ButtonProps = ComponentProps<"button"> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  );
}
