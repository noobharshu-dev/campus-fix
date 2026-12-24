export default function ReportLoading() {
  return (
    <div className="mx-auto flex max-w-[var(--form-max)] flex-col gap-4 px-4 py-8 md:px-6">
      <div className="h-10 w-56 animate-pulse rounded-[var(--radius-md)] bg-[var(--surface-subtle)]" />
      <div className="h-96 w-full animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]" />
    </div>
  );
}
