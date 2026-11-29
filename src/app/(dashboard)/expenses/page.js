import ModuleShell from "@/components/layout/ModuleShell";

export default function ExpensesPage() {
  return (
    <ModuleShell
      title="Resort Expenses"
      description="Vendor invoices, utilities, maintenance logs, and procurement."
      icon="expenses"
      highlights={[
        { label: "Month-to-Date", value: "₹3,12,400", note: "4.2% under budget" },
        { label: "Pending Approvals", value: "3", note: "₹48,500 total" },
        { label: "Top Category", value: "F&B Supply", note: "42% of spend" },
      ]}
    />
  );
}
