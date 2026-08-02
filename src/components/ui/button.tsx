import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const variants = {
  primary:
    "bg-stone-900 text-white hover:bg-stone-800 shadow-md shadow-stone-900/15 hover:shadow-lg hover:shadow-stone-900/20",
  secondary:
    "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 shadow-sm",
  ghost: "text-stone-600 hover:bg-stone-200/60 hover:text-stone-900",
  danger: "text-stone-400 hover:bg-red-50 hover:text-red-600",
};

const sizes = {
  sm: "px-3 py-1.5 text-xs rounded-full",
  md: "px-4 py-2 text-sm rounded-full",
  lg: "px-5 py-2.5 text-sm rounded-full",
  xl: "px-5 py-3 text-sm rounded-xl",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "btn-press inline-flex items-center justify-center gap-2 font-medium",
        "transition-all duration-200 ease-out",
        "hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]",
        "disabled:pointer-events-none disabled:opacity-50 disabled:transform-none disabled:shadow-none",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:ring-offset-2",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  ),
);

Button.displayName = "Button";
