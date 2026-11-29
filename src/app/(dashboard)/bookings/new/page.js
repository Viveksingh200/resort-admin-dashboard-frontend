import Link from "next/link";
import BookingForm from "@/features/bookings/components/BookingForm";

export default function NewBookingPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#8a908c]">
            Walk-in Desk Entry
          </span>
          <h1 className="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-[#181e1b]">
            New Walk-in Reservation
          </h1>
          <p className="mt-0.5 text-xs text-[#7c837e]">
            Enter walk-in guest details and collect Cash or Online payment (OTA bookings sync automatically).
          </p>
        </div>
        <Link
          href="/bookings"
          className="rounded-lg border border-[#eceae3] bg-white px-3 py-1.5 text-xs font-medium text-[#181e1b] hover:bg-[#faf9f6]"
        >
          Back to Reservations
        </Link>
      </div>

      <section className="rounded-lg border border-[#eceae3] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] sm:p-6">
        <BookingForm />
      </section>
    </div>
  );
}
