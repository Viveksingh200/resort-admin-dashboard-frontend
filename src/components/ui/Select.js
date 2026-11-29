export default function Select({
  label,
  error,
  id,
  options = [],
  placeholder,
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
      <select
        id={id}
        className={`min-h-11 w-full rounded-lg border border-[#e8e6e0] bg-white px-3.5 py-2 text-sm text-[#181e1b] outline-none transition-colors focus:border-[#1b4332] focus:ring-2 focus:ring-[#1b4332]/15 ${
          error ? "border-[#b9503a]" : ""
        } ${className}`}
        {...props}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => {
          const isString = typeof option === "string";
          const val = isString ? option : option.value;
          const text = isString ? option : option.label;
          const isDisabled = isString ? false : Boolean(option.disabled);
          return (
            <option key={val} value={val} disabled={isDisabled}>
              {text}
            </option>
          );
        })}
      </select>
      {error ? <p className="text-xs text-[#b9503a]">{error}</p> : null}
    </div>
  );
}
