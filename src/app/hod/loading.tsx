export default function HodLoading() {
  return (
    <div className="mx-auto flex max-w-[var(--container-max)] flex-col gap-5 px-4 py-8 md:px-6">
      <div className="h-10 w-56 animate-pulse rounded-[var(--radius-md)] bg-[var(--surface-subtle)]" />
      <div className="h-10 w-72 animate-pulse rounded-[var(--radius-pill)] bg-[var(--surface-subtle)]" />
      <div className="h-48 w-full animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]" />
      <div className="h-48 w-full animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]" />
    </div>
  );
}
