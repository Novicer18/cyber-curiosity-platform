"use client";

import { useRef } from "react";
import { Search, X } from "lucide-react";
import { Input, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

export type FilterSelect = {
  name: string;
  label: string;
  value?: string;
  options: { value: string; label: string }[];
};

/**
 * Progressive-enhancement filter bar: a plain GET form (works without JS),
 * auto-submitted when a select changes.
 */
export function FilterBar({
  action,
  q,
  selects,
  sort,
  placeholder = "Search…",
}: {
  action: string;
  q?: string;
  selects: FilterSelect[];
  sort?: string;
  placeholder?: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const hasFilters = Boolean(q || sort === "oldest" || selects.some((s) => s.value));

  return (
    <form
      ref={formRef}
      action={action}
      method="get"
      role="search"
      className="mb-8 grid gap-3 rounded-xl border border-border bg-surface p-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center"
    >
      <div className="relative sm:col-span-2 lg:min-w-64 lg:flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" size={16} aria-hidden />
        <label htmlFor="filter-q" className="sr-only">
          Search
        </label>
        <Input id="filter-q" name="q" type="search" defaultValue={q} placeholder={placeholder} className="pl-9" maxLength={200} />
      </div>
      {selects.map((s) => (
        <div key={s.name} className="lg:w-44">
          <label htmlFor={`filter-${s.name}`} className="sr-only">
            {s.label}
          </label>
          <Select
            id={`filter-${s.name}`}
            name={s.name}
            defaultValue={s.value ?? ""}
            onChange={() => formRef.current?.requestSubmit()}
          >
            <option value="">{s.label}</option>
            {s.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
      ))}
      <div className="lg:w-36">
        <label htmlFor="filter-sort" className="sr-only">
          Sort
        </label>
        <Select id="filter-sort" name="sort" defaultValue={sort ?? "newest"} onChange={() => formRef.current?.requestSubmit()}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </Select>
      </div>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-1">
        <Button type="submit" className="flex-1 lg:flex-none">
          Apply
        </Button>
        {hasFilters && (
          <a href={action} className="inline-flex h-10 items-center gap-1 rounded-lg px-3 text-sm text-muted hover:bg-surface-2 hover:text-fg">
            <X size={14} aria-hidden /> Clear
          </a>
        )}
      </div>
    </form>
  );
}
