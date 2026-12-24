/**
 * Shared footer. Privacy & Terms links become active routes in Phase 7.
 */
export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface-subtle)]">
      <div className="mx-auto flex max-w-[var(--container-max)] flex-col gap-2 px-4 py-6 text-[var(--text-sm)] text-[var(--text-muted)] md:flex-row md:items-center md:justify-between md:px-6">
        <p>Student project — not an official emergency channel.</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span title="Privacy policy page arrives in Phase 7" className="opacity-70">
            Privacy
          </span>
          <span title="Terms page arrives in Phase 7" className="opacity-70">
            Terms
          </span>
          <span>contact@example.edu</span>
        </div>
      </div>
    </footer>
  );
}
