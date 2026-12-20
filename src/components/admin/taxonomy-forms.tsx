"use client";

import { useActionState, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { deleteCategory, deleteTag, saveCategory, saveTag } from "@/lib/actions/taxonomy";
import type { ActionState } from "@/lib/actions/types";
import { Button } from "@/components/ui/button";
import { FieldError, FormMessage, Input, Label, Textarea } from "@/components/ui/form";
import { ConfirmButton } from "./confirm-button";

type Kind = "category" | "tag";
type Item = { id?: string; name: string; slug: string; description?: string | null };

function TaxonomyForm({ kind, item, onDone }: { kind: Kind; item?: Item; onDone?: () => void }) {
  const action = kind === "category" ? saveCategory : saveTag;
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(async (prev, fd) => {
    const res = await action(prev, fd);
    if (res.ok) onDone?.();
    return res;
  }, {});
  const e = state.fieldErrors ?? {};
  const prefix = item?.id ?? `new-${kind}`;

  return (
    <form action={dispatch} className="space-y-3">
      {item?.id && <input type="hidden" name="id" value={item.id} />}
      <FormMessage type="error">{state.error}</FormMessage>
      {!item && <FormMessage type="success">{state.ok ? state.message : undefined}</FormMessage>}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor={`${prefix}-name`}>Name</Label>
          <Input id={`${prefix}-name`} name="name" defaultValue={item?.name} required maxLength={kind === "tag" ? 40 : 60} />
          <FieldError>{e.name}</FieldError>
        </div>
        <div>
          <Label htmlFor={`${prefix}-slug`}>Slug</Label>
          <Input id={`${prefix}-slug`} name="slug" defaultValue={item?.slug} placeholder="auto-generated" maxLength={80} className="font-mono" />
          <FieldError>{e.slug}</FieldError>
        </div>
      </div>
      {kind === "category" && (
        <div>
          <Label htmlFor={`${prefix}-description`}>Description</Label>
          <Textarea id={`${prefix}-description`} name="description" rows={2} maxLength={500} defaultValue={item?.description ?? ""} />
        </div>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {item ? "Save" : (
            <>
              <Plus size={14} aria-hidden /> Add {kind}
            </>
          )}
        </Button>
        {onDone && item && (
          <Button size="sm" variant="ghost" onClick={onDone}>
            <X size={14} aria-hidden /> Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

export function CreateTaxonomy({ kind }: { kind: Kind }) {
  return <TaxonomyForm kind={kind} />;
}

export function TaxonomyRow({ kind, item, count }: { kind: Kind; item: Required<Pick<Item, "id">> & Item; count: number }) {
  const [editing, setEditing] = useState(false);
  const del = kind === "category" ? deleteCategory : deleteTag;

  if (editing) {
    return (
      <li className="px-4 py-4">
        <TaxonomyForm kind={kind} item={item} onDone={() => setEditing(false)} />
      </li>
    );
  }
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="font-medium text-fg">{kind === "tag" ? `#${item.name}` : item.name}</p>
        <p className="font-mono text-xs text-subtle">
          /{item.slug} · {count} post{count === 1 ? "" : "s"}
        </p>
        {item.description && <p className="mt-1 text-sm text-muted">{item.description}</p>}
      </div>
      <div className="flex gap-1">
        <Button size="sm" variant="ghost" onClick={() => setEditing(true)} aria-label={`Edit ${item.name}`}>
          <Pencil size={14} aria-hidden /> Edit
        </Button>
        <form action={del}>
          <input type="hidden" name="id" value={item.id} />
          <ConfirmButton
            size="sm"
            variant="danger"
            message={`Delete ${kind} "${item.name}"?${count ? ` It is used by ${count} post(s); they will be ${kind === "category" ? "uncategorized" : "untagged"}.` : ""}`}
            aria-label={`Delete ${item.name}`}
          >
            <Trash2 size={14} aria-hidden />
          </ConfirmButton>
        </form>
      </div>
    </li>
  );
}
