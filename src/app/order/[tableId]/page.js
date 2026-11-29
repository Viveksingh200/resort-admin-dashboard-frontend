import { Suspense } from "react";
import Link from "next/link";

async function TableOrderContent({ params }) {
  const { tableId } = await params;

  return (
    <div className="space-y-4 rounded-[10px] border border-[#e8e6e0] bg-white p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7c837e]">
            Kitchen Live Queue
          </p>
          <h2 className="text-lg font-semibold text-[#181e1b]">
            Table {tableId}
          </h2>
        </div>
        <span className="rounded-full bg-[#eaf1ec] px-3 py-1 text-xs font-medium text-[#1b4332]">
          QR Ordering Live
        </span>
      </div>
      <p className="text-sm text-[#5a635e]">
        Mobile-ready guest order session for table{" "}
        <span className="font-semibold text-[#181e1b]">{tableId}</span>. Items
        submitted here sync directly with the Resortia restaurant queue and
        guest room folio.
      </p>
    </div>
  );
}

export default function TableOrderPage({ params }) {
  return (
    <main className="mx-auto min-h-screen max-w-2xl bg-[#f7f6f2] p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-[#181e1b]">
          Resortia Table Ordering
        </h1>
        <Link
          href="/restaurant"
          className="rounded-lg border border-[#e8e6e0] bg-white px-3 py-1.5 text-xs font-medium text-[#181e1b] hover:bg-[#faf9f6]"
        >
          Back to Restaurant
        </Link>
      </div>
      <Suspense
        fallback={
          <div className="rounded-[10px] border border-[#e8e6e0] bg-white p-5 text-sm text-[#6c736f]">
            Loading table session...
          </div>
        }
      >
        <TableOrderContent params={params} />
      </Suspense>
    </main>
  );
}
