import { CsvUploadForm } from "@/app/components/CsvUploadForm";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          ShipLog
        </h1>
        <p className="mt-1 text-zinc-400">
          Upload tracking numbers to monitor for exceptions.
        </p>
      </header>

      <section className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-6">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-zinc-500">
          Import shipments
        </h2>
        <CsvUploadForm />
      </section>
    </main>
  );
}
