import Link from "next/link";
import { Icon } from "@/components/ui/Icons";

export default function ModuleShell({
  title,
  description,
  icon = "dashboard",
  actionLabel = "Back to Overview",
  actionHref = "/dashboard",
  highlights = [],
  children,
}) {
  return (
    <div className="space-y-4">
      <section className="flex flex-col gap-3 rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#eaf1ec] text-[#1b4332]">
            <Icon name={icon} className="h-4 w-4" />
          </span>
          <div>
            <h1 className="text-base font-semibold text-[#181e1b]">{title}</h1>
            <p className="mt-0.5 text-xs text-[#7c837e]">{description}</p>
          </div>
        </div>
        <Link
          href={actionHref}
          className="inline-flex h-9 items-center justify-center rounded-lg border border-[#eceae3] bg-[#faf9f6] px-3.5 text-xs font-medium text-[#181e1b] hover:bg-[#f2f0ea]"
        >
          {actionLabel}
        </Link>
      </section>

      {highlights.length > 0 ? (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {highlights.map((card) => (
            <div
              key={card.label}
              className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
            >
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
                {card.label}
              </p>
              <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] tabular-nums text-[#181e1b]">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-[#7c837e]">{card.note}</p>
            </div>
          ))}
        </section>
      ) : null}

      {children}
    </div>
  );
}
