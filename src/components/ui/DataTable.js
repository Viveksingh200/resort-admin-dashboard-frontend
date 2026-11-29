export default function DataTable({
  columns = [],
  data = [],
  emptyMessage = "No records found.",
  onRowClick,
  renderMobileCard,
  embedded = false,
}) {
  if (data.length === 0) {
    return (
      <div
        className={`${
          embedded
            ? "border-t border-[#f0eee8] py-10"
            : "rounded-lg border border-[#eceae3] bg-[#faf9f6] px-4 py-10"
        } text-center text-xs text-[#7c837e]`}
      >
        {emptyMessage}
      </div>
    );
  }

  return (
    <div>
      {renderMobileCard ? (
        <div className="divide-y divide-[#f0eee8] md:hidden">
          {data.map((row, rowIndex) => (
            <div key={row.id ?? rowIndex}>{renderMobileCard(row)}</div>
          ))}
        </div>
      ) : null}

      <div
        className={`${renderMobileCard ? "hidden md:block" : "block"} ${
          embedded
            ? "overflow-x-auto"
            : "overflow-x-auto rounded-lg border border-[#eceae3] bg-white"
        }`}
      >
        <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
          <thead
            className={`border-b border-[#f0eee8] font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c] ${
              embedded ? "bg-transparent" : "bg-[#faf9f6]"
            }`}
          >
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`whitespace-nowrap px-3 py-2.5 font-medium first:pl-0 last:pr-0 ${
                    embedded ? "" : "first:pl-4 last:pr-4"
                  } ${column.headerClassName || ""}`}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f2f0ea]">
            {data.map((row, rowIndex) => (
              <tr
                key={row.id ?? rowIndex}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={
                  onRowClick
                    ? "cursor-pointer transition-colors hover:bg-[#faf9f6]"
                    : "transition-colors hover:bg-[#faf9f6]/70"
                }
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-3 py-3 text-[#181e1b] first:pl-0 last:pr-0 ${
                      embedded ? "" : "first:pl-4 last:pr-4"
                    } ${column.cellClassName || ""}`}
                  >
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
