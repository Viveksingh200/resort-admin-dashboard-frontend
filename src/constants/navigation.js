export const NAV_GROUPS = [
  {
    title: "Workspace",
    items: [
      { href: "/dashboard", label: "Overview", icon: "dashboard" },
      { href: "/bookings", label: "Reservations", icon: "bookings" },
      { href: "/calendar", label: "Calendar", icon: "calendar" },
      { href: "/rooms", label: "Rooms", icon: "rooms" },
    ],
  },
  {
    title: "Operations",
    items: [
      { href: "/calls", label: "Calls", icon: "phone", badge: "2" },
      { href: "/restaurant", label: "Restaurant", icon: "restaurant", badge: "3" },
      { href: "/inventory", label: "Inventory", icon: "inventory" },
      { href: "/expenses", label: "Expenses", icon: "expenses" },
    ],
  },
  {
    title: "People",
    items: [
      { href: "/employees", label: "Employees", icon: "employees" },
      { href: "/account", label: "Account", icon: "bank" },
      { href: "/reports", label: "Reports", icon: "reports" },
    ],
  },
];

export const MOBILE_QUICK_NAV = [
  { href: "/dashboard", label: "Overview", icon: "dashboard" },
  { href: "/bookings", label: "Bookings", icon: "bookings" },
  { href: "/calls", label: "Calls", icon: "phone" },
  { href: "/rooms", label: "Rooms", icon: "rooms" },
];

const EXTRA_ROUTE_TITLES = [
  { prefix: "/bookings/new", title: "New Reservation" },
  { prefix: "/guests", title: "Guests" },
  { prefix: "/inventory", title: "Inventory" },
  { prefix: "/expenses", title: "Expenses" },
  { prefix: "/settings", title: "Settings" },
];

export function getPageTitle(pathname) {
  if (!pathname) return "Overview";

  for (const extra of EXTRA_ROUTE_TITLES) {
    if (pathname.startsWith(extra.prefix)) return extra.title;
  }

  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
        return item.label;
      }
    }
  }

  return "Overview";
}
