"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { deleteMyAccount } from "@/lib/api/myClient";
import { toUserMessage } from "@/lib/errors";

/**
 * Confirmation-gated account deletion section on /my.
 * Backed by the server-only delete-account Supabase Edge Function.
 */
export function DeleteAccountSection() {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const canDelete = confirmText.trim().toUpperCase() === "DELETE";

  async function handleDelete() {
    if (!canDelete || busy) return;
    setBusy(true);
    setErrorMessage(null);
    try {
      await deleteMyAccount();
      router.push("/");
      router.refresh();
    } catch (error) {
      setErrorMessage(toUserMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-label="Account management"
      className="surface-card flex flex-col gap-3 p-4 sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-[var(--text-h2)] font-bold">Account</h2>
        <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
          Deleting your account removes your login, notifications, &ldquo;Me
          too&rdquo; votes, and uploaded photo files. Past reports stay on the
          public board anonymously without linking back to you.
        </p>
      </div>

      {!confirmOpen ? (
        <div>
          <Button
            variant="secondary"
            onClick={() => setConfirmOpen(true)}
            className="text-[var(--status-reopened-fg)]"
          >
            <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Delete my account</span>
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] bg-[var(--status-reopened-bg)] p-4">
          <p className="text-[var(--text-sm)] font-semibold text-[var(--status-reopened-fg)]">
            This action cannot be undone. Type{" "}
            <span className="font-mono-num">DELETE</span> to confirm.
          </p>

          <label htmlFor="delete-confirm-input" className="sr-only">
            Type DELETE to confirm account deletion
          </label>
          <input
            id="delete-confirm-input"
            type="text"
            autoComplete="off"
            placeholder="DELETE"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="min-h-[var(--tap-min)] w-full max-w-xs rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--text-body)] text-[var(--text)]"
          />

          {errorMessage && (
            <p
              role="alert"
              className="text-[var(--text-sm)] font-medium text-[var(--status-reopened-fg)]"
            >
              {errorMessage}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <Button
              disabled={!canDelete || busy}
              onClick={() => void handleDelete()}
              className="bg-[var(--status-reopened-fg)] text-white hover:opacity-90"
            >
              <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {busy ? "Deleting account..." : "Permanently delete account"}
              </span>
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => {
                setConfirmOpen(false);
                setConfirmText("");
                setErrorMessage(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
