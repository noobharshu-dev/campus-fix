"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Check, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { addMeToo, hasActiveSession } from "@/lib/api/issuesClient";
import { AppError, toUserMessage } from "@/lib/errors";

export interface IssueMeTooButtonProps {
  issueId: string;
  initialCount: number;
  initialLoggedIn: boolean;
}

/**
 * Adds a priority-only "Me too" vote on an open issue.
 * Redirects logged-out users to /login?next=/issue/[id].
 */
export function IssueMeTooButton({
  issueId,
  initialCount,
  initialLoggedIn,
}: IssueMeTooButtonProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [count, setCount] = useState(initialCount);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  async function handleClick() {
    if (busy || added) return;
    setBusy(true);
    setErrorMessage(null);
    setInfoMessage(null);

    try {
      const loggedIn = initialLoggedIn || (await hasActiveSession());
      if (!loggedIn) {
        router.push(`/login?next=${encodeURIComponent(`/issue/${issueId}`)}`);
        return;
      }

      await addMeToo(issueId);
      setAdded(true);
      setInfoMessage("Me too recorded. Higher count helps the department prioritize.");
      await queryClient.invalidateQueries({ queryKey: ["public-issues"] });
      router.refresh();
      setCount((prev) => prev + 1);
    } catch (error) {
      if (error instanceof AppError && error.code === "AUTH_REQUIRED") {
        router.push(`/login?next=${encodeURIComponent(`/issue/${issueId}`)}`);
        return;
      }
      setErrorMessage(toUserMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant={added ? "secondary" : "primary"}
          disabled={busy || added}
          onClick={() => void handleClick()}
        >
          {added ? (
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>
            {added ? "Added Me too" : busy ? "Adding..." : "Me too — I see this"}
          </span>
        </Button>

        <span className="text-[var(--text-sm)] font-semibold text-[var(--text)]">
          <span className="font-mono-num">{count}</span>{" "}
          {count === 1 ? "student reported" : "students reported"}
        </span>
      </div>

      {infoMessage && (
        <p
          role="status"
          className="text-[var(--text-xs)] font-medium text-[var(--status-resolved-fg)]"
        >
          {infoMessage}
        </p>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="text-[var(--text-sm)] font-medium text-[var(--status-reopened-fg)]"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}
