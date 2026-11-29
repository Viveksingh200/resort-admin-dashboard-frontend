export default function Input({
  label,
  error,
  hint,
  id,
  className = "",
  ...props
}) {
  return (
    <div className="space-y-1.5">
      {label ? (
        <label
          htmlFor={id}
          className="block font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-[#6c736f]"
        >
          {label}
        </label>
      ) : null}
      <input
        id={id}
        className={`min-h-11 w-full rounded-lg border border-[#e8e6e0] bg-white px-3.5 py-2 text-sm text-[#181e1b] placeholder:text-[#8a908c] outline-none transition-colors focus:border-[#1b4332] focus:ring-2 focus:ring-[#1b4332]/15 ${
          error ? "border-[#b9503a] focus:border-[#b9503a]" : ""
        } ${className}`}
        {...props}
      />
      {error ? (
        <p className="text-xs text-[#b9503a]">{error}</p>
      ) : hint ? (
        <p className="text-xs text-[#7c837e]">{hint}</p>
      ) : null}
    </div>
  );
}
