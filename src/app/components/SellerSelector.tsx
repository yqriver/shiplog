"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

interface Seller {
  id: string;
  name: string;
  email: string;
}

interface SellerSelectorProps {
  value: string | null;
  includeAll?: boolean;
}

export function SellerSelector({
  value,
  includeAll = true,
}: SellerSelectorProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/sellers")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load sellers");
        const data = await res.json();
        setSellers(data.sellers ?? []);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load sellers");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  function handleChange(selected: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (selected) {
      params.set("sellerId", selected);
    } else {
      params.delete("sellerId");
    }
    router.push(`${pathname}?${params.toString()}`);
  }

  if (loading) {
    return (
      <select disabled className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-400">
        <option>Loading sellers...</option>
      </select>
    );
  }

  if (error) {
    return (
      <span className="text-sm text-red-400">{error}</span>
    );
  }

  return (
    <select
      value={value ?? "all"}
      onChange={(e) => {
        const selected = e.target.value;
        handleChange(selected === "all" ? null : selected);
      }}
      className="rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-200"
    >
      {includeAll && (
        <option value="all">All sellers</option>
      )}
      {sellers.map((seller) => (
        <option key={seller.id} value={seller.id}>
          {seller.name} ({seller.email})
        </option>
      ))}
    </select>
  );
}
