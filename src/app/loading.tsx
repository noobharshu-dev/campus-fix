/**
 * Route-level loading skeleton for the public board.
 */
export default function Loading() {
  return (
    <div className="mx-auto flex max-w-[var(--container-max)] flex-col gap-6 px-4 py-8 md:px-6">
      <div className="h-32 w-full animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
        <div className="h-72 w-full animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]" />
        <div className="h-72 w-full animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]" />
      </div>
    </div>
  );
}
