import Link from "next/link";

interface NavProps {
  current: "dashboard" | "shipments" | "alerts" | "sync-runs" | "sellers";
}

const items: { key: NavProps["current"]; label: string; href: string }[] = [
  { key: "dashboard", label: "Dashboard", href: "/" },
  { key: "shipments", label: "Shipments", href: "/shipments" },
  { key: "alerts", label: "Alerts", href: "/alerts" },
  { key: "sync-runs", label: "Sync runs", href: "/sync-runs" },
  { key: "sellers", label: "Sellers", href: "/sellers" },
];

export function Nav({ current }: NavProps) {
  return (
    <nav className="mb-8 flex gap-4 border-b border-zinc-800 pb-4">
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          className={`text-sm ${
            item.key === current
              ? "font-medium text-white"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
