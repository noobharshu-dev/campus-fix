export default function IssueLoading() {
  return (
    <div className="mx-auto flex max-w-[var(--container-max)] flex-col gap-6 px-4 py-8 md:px-6">
      <div className="h-6 w-40 animate-pulse rounded bg-[var(--surface-subtle)]" />
      <div className="h-56 w-full animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="h-64 w-full animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]" />
      </div>
    </div>
  );
}
