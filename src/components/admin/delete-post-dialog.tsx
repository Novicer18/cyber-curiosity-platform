"use client";

import { useActionState, useRef, useState, type ReactNode } from "react";
import { deletePost } from "@/lib/actions/posts";
import type { ActionState } from "@/lib/actions/types";
import { Button } from "@/components/ui/button";
import { FormMessage, Input, Label } from "@/components/ui/form";

/** Deletion requires typing DELETE — checked on the client and the server. */
export function DeletePostDialog({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [confirm, setConfirm] = useState("");
  const [state, action, pending] = useActionState<ActionState, FormData>(deletePost, {});

  return (
    <>
      <Button variant="danger" onClick={() => ref.current?.showModal()}>
        {children}
      </Button>
      <dialog
        ref={ref}
        aria-labelledby="delete-title"
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-danger/40 bg-surface p-6 text-fg backdrop:bg-black/70"
        onClose={() => setConfirm("")}
      >
        <form action={action} className="space-y-4">
          <input type="hidden" name="id" value={id} />
          <h2 id="delete-title" className="text-lg font-semibold">
            Delete this post?
          </h2>
          <p className="text-sm text-muted">
            <span className="font-medium text-fg">“{title}”</span> will be permanently deleted. This cannot be undone.
          </p>
          <FormMessage type="error">{state.error}</FormMessage>
          <div>
            <Label htmlFor="confirm-delete">
              Type <span className="font-mono text-danger">DELETE</span> to confirm
            </Label>
            <Input id="confirm-delete" name="confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => ref.current?.close()}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={confirm !== "DELETE" || pending}>
              {pending ? "Deleting…" : "Delete permanently"}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
