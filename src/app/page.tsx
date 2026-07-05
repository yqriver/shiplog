import { redirect } from "next/navigation";
import { getFounderSession } from "@/lib/auth";
import { CsvUploadForm } from "@/app/components/CsvUploadForm";

export default async function HomePage() {
  const session = await getFounderSession();

  if (!session.isAuthenticated) {
    redirect("/login");
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            ShipLog
          </h1>
          <p className="mt-1 text-zinc-400">
            Upload tracking numbers to monitor for exceptions.
          </p>
        </div>
        <form action="/api/auth" method="post" className="hidden">
          <input type="hidden" name="_method" value="DELETE" />
          <button
            type="submit"
            className="rounded border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800"
          >
            Log out
          </button>
        </form>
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
