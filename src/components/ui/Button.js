const VARIANT_CLASSES = {
  primary:
    "bg-[#1b4332] text-white hover:bg-[#143527] focus-visible:ring-[#1b4332]/30",
  secondary:
    "bg-[#f7f6f2] text-[#181e1b] border border-[#e8e6e0] hover:bg-[#efede6] focus-visible:ring-[#181e1b]/20",
  outline:
    "border border-[#e8e6e0] bg-white text-[#181e1b] hover:bg-[#faf9f6] focus-visible:ring-[#1b4332]/20",
  ghost:
    "bg-transparent text-[#5a635e] hover:bg-[#f2efe9] hover:text-[#181e1b] focus-visible:ring-[#1b4332]/20",
  danger:
    "bg-[#b9503a] text-white hover:bg-[#9c412e] focus-visible:ring-[#b9503a]/30",
};

const SIZE_CLASSES = {
  sm: "h-8 px-3 text-xs",
  md: "h-9 px-3.5 text-xs sm:text-[13px]",
  lg: "h-10 px-4 text-sm",
};

export default function Button({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  className = "",
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
