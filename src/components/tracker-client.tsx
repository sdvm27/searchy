"use client";

import { useEffect, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import {
  APPLICATION_STATUSES,
  STATUS_LABELS,
  type ApplicationStatus,
} from "@/lib/constants";
import type { ApplicationRow } from "@/lib/types";
import { companyInitials, cn } from "@/lib/utils";
import { FitScoreBadge } from "@/components/fit-score";
import { useBottomBanner } from "@/components/bottom-banner";
import { Button } from "@/components/ui/button";

async function patchApplication(id: string, body: Record<string, unknown>) {
  const res = await fetch(`/api/applications/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error("Update failed");
  return res.json();
}

function ApplicationCard({
  app,
  onChange,
  onDelete,
}: {
  app: ApplicationRow;
  onChange: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="rounded-xl border border-stone-200/80 bg-white p-3 shadow-sm shadow-stone-200/40">
      <div className="flex items-start gap-2">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-xs font-bold text-stone-700">
          {companyInitials(app.company)}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold leading-tight">{app.title}</h3>
          <p className="truncate text-xs text-stone-600">{app.company}</p>
        </div>
        <FitScoreBadge score={app.fitScore} />
      </div>
      {app.location && (
        <p className="mt-2 text-xs text-stone-500">{app.location}</p>
      )}
      {app.appliedAt && app.status !== "saved" && (
        <p className="mt-1 text-xs text-stone-500">
          Applied {formatDistanceToNow(new Date(app.appliedAt), { addSuffix: true })}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select
          className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-xs"
          value={app.status}
          onChange={async (e) => {
            await patchApplication(app.id, { status: e.target.value });
            onChange();
          }}
        >
          {APPLICATION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        {app.sourceUrl && (
          <a
            href={app.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-stone-700 hover:underline"
          >
            Open <ExternalLink className="h-3 w-3" />
          </a>
        )}
        <Button
          type="button"
          variant="danger"
          size="sm"
          className="ml-auto !rounded-lg !p-1"
          onClick={async () => {
            if (!confirm("Delete this application?")) return;
            await fetch(`/api/applications/${app.id}`, { method: "DELETE" });
            onDelete();
          }}
          aria-label="Delete"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </article>
  );
}

export function TrackerClient() {
  const { showBanner } = useBottomBanner();
  const [apps, setApps] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"board" | "table">("board");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    title: "",
    company: "",
    location: "",
    sourceUrl: "",
  });

  const reload = async () => {
    const res = await fetch("/api/applications");
    const data = await res.json();
    setApps(data.applications ?? []);
    setLoading(false);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/applications");
      const data = await res.json();
      if (cancelled) return;
      setApps(data.applications ?? []);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const grouped = APPLICATION_STATUSES.reduce(
    (acc, status) => {
      acc[status] = apps.filter((a) => a.status === status);
      return acc;
    },
    {} as Record<ApplicationStatus, ApplicationRow[]>,
  );

  if (loading) {
    return <p className="text-sm text-stone-600">Loading tracker…</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl tracking-tight">Application tracker</h1>
          <p className="mt-1 text-sm text-stone-600">
            {apps.length} roles · move cards as you progress
          </p>
        </div>
        <div className="flex gap-2">
          <div className="flex rounded-full border border-stone-200 bg-white p-0.5 text-sm">
            {(["board", "table"] as const).map((v) => (
              <Button
                key={v}
                type="button"
                size="sm"
                variant={view === v ? "primary" : "ghost"}
                className={cn("capitalize", view !== v && "!shadow-none")}
                onClick={() => setView(v)}
              >
                {v}
              </Button>
            ))}
          </div>
          <Button type="button" className="btn-shimmer" onClick={() => setShowAdd((s) => !s)}>
            <Plus className="h-4 w-4" /> Add job
          </Button>
        </div>
      </div>

      {showAdd && (
        <form
          className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 md:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            await fetch("/api/applications", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...form, status: "saved" }),
            });
            setForm({ title: "", company: "", location: "", sourceUrl: "" });
            setShowAdd(false);
            showBanner("Application added to tracker", "success");
            reload();
          }}
        >
          <input
            required
            placeholder="Job title"
            className="rounded-lg border border-stone-200 px-3 py-2 text-sm"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <input
            required
            placeholder="Company"
            className="rounded-lg border border-stone-200 px-3 py-2 text-sm"
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
          />
          <input
            placeholder="Location"
            className="rounded-lg border border-stone-200 px-3 py-2 text-sm"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          />
          <input
            placeholder="Job URL"
            className="rounded-lg border border-stone-200 px-3 py-2 text-sm"
            value={form.sourceUrl}
            onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
          />
          <Button type="submit" size="lg" className="md:col-span-2 w-full md:w-auto">
            Save to tracker
          </Button>
        </form>
      )}

      {apps.length === 0 && (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white/60 p-12 text-center">
          <p className="font-medium">No applications yet</p>
          <p className="mt-1 text-sm text-stone-600">
            Run a search or add a job manually to start your pipeline.
          </p>
        </div>
      )}

      {view === "board" && apps.length > 0 && (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {APPLICATION_STATUSES.map((status) => (
            <section
              key={status}
              className="w-64 shrink-0 rounded-2xl bg-stone-200/40 p-2"
            >
              <h2 className="px-2 py-2 text-xs font-semibold uppercase tracking-wide text-stone-600">
                {STATUS_LABELS[status]} ({grouped[status].length})
              </h2>
              <div className="space-y-2">
                {grouped[status].map((app) => (
                  <ApplicationCard
                    key={app.id}
                    app={app}
                    onChange={reload}
                    onDelete={() => {
                      reload();
                      showBanner("Application removed", "info");
                    }}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {view === "table" && apps.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-100 text-xs uppercase text-stone-500">
              <tr>
                <th className="p-3">Role</th>
                <th className="p-3">Company</th>
                <th className="p-3">Status</th>
                <th className="p-3">Fit</th>
                <th className="p-3">Applied</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((app) => (
                <tr key={app.id} className="border-b border-stone-50">
                  <td className="p-3 font-medium">{app.title}</td>
                  <td className="p-3">{app.company}</td>
                  <td className="p-3">{STATUS_LABELS[app.status]}</td>
                  <td className="p-3">{app.fitScore ?? "—"}</td>
                  <td className="p-3">
                    {app.appliedAt
                      ? new Date(app.appliedAt).toLocaleDateString()
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
