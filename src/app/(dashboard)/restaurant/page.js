import Link from "next/link";
import ModuleShell from "@/components/layout/ModuleShell";
import { RESTAURANT_ORDERS } from "@/constants/dashboard-data";

export default function RestaurantPage() {
  return (
    <ModuleShell
      title="Restaurant & Kitchen Queue"
      description="Active dining orders, room service tickets, and QR table sessions."
      icon="restaurant"
      highlights={[
        { label: "Active Tickets", value: "03", note: "Live kitchen queue" },
        { label: "Today F&B Sales", value: "₹24,450", note: "18% of daily revenue" },
        { label: "Avg Prep Time", value: "14 min", note: "All stations normal" },
      ]}
    >
      <section className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-5">
        <div className="divide-y divide-[#f2f0ea]">
          {RESTAURANT_ORDERS.map((order) => (
            <Link
              key={order.id}
              href={`/order/${order.tableId}`}
              className="flex flex-col justify-between gap-2 py-3.5 first:pt-1 last:pb-1 hover:bg-[#faf9f6] sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#181e1b]">
                    {order.id}
                  </span>
                  <span className="text-xs text-[#6c736f]">
                    {order.guestLine}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#8a908c]">
                  {order.itemsLine}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-[#8a908c]">{order.elapsed}</span>
                <span className="rounded-full bg-[#eaf1ec] px-2.5 py-0.5 text-[11px] font-medium text-[#1b4332]">
                  {order.status}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </ModuleShell>
  );
}
