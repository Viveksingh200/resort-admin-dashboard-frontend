import { Icon } from "@/components/ui/Icons";

const TAB_OPTIONS = [
  "All",
  "Needs Action",
  "Checked in",
  "Arriving",
  "Confirmed",
];
const TYPE_OPTIONS = ["All Types", "OTA", "Walk-in"];
const PAYMENT_OPTIONS = ["All Payments", "Cash", "Online"];

export default function BookingFilters({
  status = "All",
  bookingType = "All Types",
  paymentMethod = "All Payments",
  search = "",
  onStatusChange,
  onBookingTypeChange,
  onPaymentMethodChange,
  onSearchChange,
  onReset,
}) {
  return (
    <div className="space-y-3 border-b border-[#f0eee8] pb-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:border-b sm:border-[#f0eee8]">
        <div className="-mb-px flex items-center gap-4 overflow-x-auto">
          {TAB_OPTIONS.map((option) => {
            const active = status === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => onStatusChange?.(option)}
                className={`whitespace-nowrap border-b-2 pb-2.5 text-xs transition-colors ${
                  active
                    ? "border-[#181e1b] font-medium text-[#181e1b]"
                    : "border-transparent font-normal text-[#7c837e] hover:text-[#181e1b]"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pb-0 sm:pb-2.5">
          <div className="relative flex-1 sm:w-44 sm:flex-none">
            <Icon
              name="search"
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a908c]"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => onSearchChange?.(event.target.value)}
              placeholder="Search guests"
              aria-label="Search guests"
              className="h-8 w-full rounded-lg border border-[#eceae3] bg-white pl-8 pr-2.5 text-xs text-[#181e1b] placeholder:text-[#8a908c] outline-none focus:border-[#1b4332]"
            />
          </div>
          {onReset ? (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#eceae3] bg-white px-2.5 text-xs font-medium text-[#5a635e] hover:bg-[#faf9f6] hover:text-[#181e1b]"
            >
              <Icon name="filter" className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      {onBookingTypeChange || onPaymentMethodChange ? (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          {onBookingTypeChange ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {TYPE_OPTIONS.map((option) => {
                const active = bookingType === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onBookingTypeChange(option)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? "bg-[#1b4332] text-white"
                        : "border border-[#eceae3] bg-[#faf9f6] text-[#5a635e] hover:text-[#181e1b]"
                    }`}
                  >
                    {option === "OTA"
                      ? "OTA (Auto-sync)"
                      : option === "Walk-in"
                        ? "Walk-in (Manual)"
                        : option}
                  </button>
                );
              })}
            </div>
          ) : null}

          {onPaymentMethodChange ? (
            <div className="flex items-center gap-1.5">
              {PAYMENT_OPTIONS.map((option) => {
                const active = paymentMethod === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onPaymentMethodChange(option)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? "bg-[#f4ece4] text-[#9d6b43] border border-[#e7d6c6]"
                        : "border border-[#eceae3] bg-white text-[#6c736f] hover:text-[#181e1b]"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
