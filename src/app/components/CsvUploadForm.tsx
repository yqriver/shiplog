"use client";

import { useState } from "react";

interface CsvUploadResult {
  created: number;
  updated: number;
  unchanged: number;
  invalidRows: { row: number; reason: string }[];
}

interface CsvUploadFormProps {
  sellerId?: string | null;
}

export function CsvUploadForm({ sellerId }: CsvUploadFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<CsvUploadResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const text = await file.text();
      const url = sellerId
        ? `/api/import-csv?sellerId=${encodeURIComponent(sellerId)}`
        : "/api/import-csv";

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/csv" },
        body: text,
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Upload failed");
        return;
      }

      setResult({
        created: data.created ?? 0,
        updated: data.updated ?? 0,
        unchanged: data.unchanged ?? 0,
        invalidRows: data.invalidRows ?? [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  const savedCount = result
    ? result.created + result.updated + result.unchanged
    : 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block text-sm text-zinc-300">
        CSV file
        <input
          type="file"
          accept=".csv"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="mt-2 block w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm file:mr-4 file:rounded file:border-0 file:bg-zinc-800 file:px-3 file:py-1 file:text-zinc-200"
        />
      </label>

      <p className="text-xs text-zinc-500">
        Expected columns: tracking_number, carrier, order_reference
      </p>

      <button
        type="submit"
        disabled={!file || loading}
        className="rounded bg-white px-4 py-2 text-sm font-medium text-zinc-950 hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Uploading..." : "Upload shipments"}
      </button>

      {error && (
        <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-2">
          <div className="text-sm text-emerald-400">
            Saved {savedCount} shipment{savedCount === 1 ? "" : "s"}
            {result.created > 0 && ` (${result.created} new)`}
            {result.updated > 0 && ` (${result.updated} updated)`}
            {result.unchanged > 0 && ` (${result.unchanged} unchanged)`}
            .
          </div>

          {result.invalidRows.length > 0 && (
            <div className="rounded border border-yellow-900/50 bg-yellow-950/30 p-3">
              <p className="mb-2 text-sm font-medium text-yellow-200">
                Skipped {result.invalidRows.length} invalid row
                {result.invalidRows.length === 1 ? "" : "s"}:
              </p>
              <ul className="max-h-40 overflow-auto text-xs text-yellow-100">
                {result.invalidRows.map((row) => (
                  <li key={row.row}>
                    Row {row.row}: {row.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
