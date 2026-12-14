import DocumentsManager from "@/components/rag/DocumentsManager";

export default function DocumentsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Documents
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Upload, process and manage your AI knowledge base.
        </p>
      </div>

      <DocumentsManager />
    </main>
  );
}