import ModuleShell from "@/components/layout/ModuleShell";

export default function GuestsPage() {
  return (
    <ModuleShell
      title="Guest Directory"
      description="In-house guests, VIP profiles, and concierge preferences."
      icon="guests"
      highlights={[
        { label: "In-House Guests", value: "46", note: "Across 22 occupied rooms" },
        { label: "VIP Members", value: "8", note: "2 arriving today" },
        { label: "Repeat Stays", value: "34%", note: "Past 90 days" },
      ]}
    />
  );
}
