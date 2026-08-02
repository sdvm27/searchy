"use client";

import { useEffect, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { JOB_FEEDS, SENIORITY_BANDS } from "@/lib/constants";
import { PAY_REGIONS, getPayRegion, type PayRegionId } from "@/lib/pay-regions";
import type { SeniorityBand } from "@/lib/constants";
import { useBottomBanner } from "@/components/bottom-banner";
import { Button } from "@/components/ui/button";

type Profile = {
  location: string | null;
  remoteOnly: number;
  salaryMin: number | null;
  salaryMax: number | null;
  payRegion: string | null;
  salaryCurrency: string | null;
  experienceYears: number | null;
  seniorityBand: SeniorityBand | null;
  keywordsBoost: string | null;
  keywordsBlock: string | null;
  jobFeeds: string | null;
};

type ResumeMeta = {
  fileName: string;
  uploadedAt: string;
};

export function ProfileClient() {
  const { showBanner } = useBottomBanner();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [resume, setResume] = useState<ResumeMeta | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const reload = async () => {
    const res = await fetch("/api/profile");
    const data = await res.json();
    setProfile(data.profile);
    if (data.latestResume) {
      setResume({
        fileName: data.latestResume.fileName,
        uploadedAt: data.latestResume.uploadedAt,
      });
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/profile");
      const data = await res.json();
      if (cancelled) return;
      setProfile(data.profile);
      if (data.latestResume) {
        setResume({
          fileName: data.latestResume.fileName,
          uploadedAt: data.latestResume.uploadedAt,
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!profile) {
    return <p className="text-sm text-stone-600">Loading profile…</p>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="font-serif text-3xl tracking-tight">Profile & resume</h1>
        <p className="mt-1 text-sm text-stone-600">
          Preferences drive search filters and fit scoring.
        </p>
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
          Resume
        </h2>
        {resume && (
          <p className="mt-2 text-sm text-stone-700">
            Latest: <span className="font-medium">{resume.fileName}</span> (
            {new Date(resume.uploadedAt).toLocaleString()})
          </p>
        )}
        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 py-8 hover:bg-stone-100/80">
          <input
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            className="hidden"
            disabled={uploading}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setUploading(true);
              const fd = new FormData();
              fd.append("file", file);
              const res = await fetch("/api/resume", { method: "POST", body: fd });
              setUploading(false);
              if (!res.ok) {
                const err = await res.json();
                const msg = err.error ?? "Upload failed";
                showBanner(msg, "error");
                return;
              }
              showBanner("Resume uploaded and parsed", "success");
              reload();
            }}
          />
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-stone-500" />
          ) : (
            <Upload className="h-6 w-6 text-stone-500" />
          )}
          <span className="mt-2 text-sm font-medium">Upload PDF or DOCX</span>
        </label>
      </section>

      <form
        className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          const res = await fetch("/api/profile", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...profile,
              remoteOnly: profile.remoteOnly === 1,
            }),
          });
          setSaving(false);
          if (!res.ok) {
            const msg = "Could not save profile";
            showBanner(msg, "error");
            return;
          }
          const data = await res.json();
          setProfile(data.profile);
          showBanner("Profile saved", "success");
        }}
      >
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
          Job preferences
        </h2>

        <label className="block text-sm">
          <span className="text-stone-600">Location</span>
          <input
            className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
            placeholder="e.g. San Francisco, CA"
            value={profile.location ?? ""}
            onChange={(e) => setProfile({ ...profile, location: e.target.value })}
          />
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={profile.remoteOnly === 1}
            onChange={(e) =>
              setProfile({ ...profile, remoteOnly: e.target.checked ? 1 : 0 })
            }
          />
          Remote only
        </label>

        <label className="block text-sm">
          <span className="text-stone-600">Pay market</span>
          <select
            className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
            value={profile.payRegion ?? "us"}
            onChange={(e) => {
              const region = getPayRegion(e.target.value);
              setProfile({
                ...profile,
                payRegion: e.target.value as PayRegionId,
                salaryCurrency: region.currency,
              });
            }}
          >
            {PAY_REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label} ({r.currency})
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-stone-500">
            Salary range below is in {getPayRegion(profile.payRegion).currency} per year.
            Listed jobs are converted from USD when comparing pay.
          </p>
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="text-stone-600">
              Min salary (annual, {getPayRegion(profile.payRegion).currency})
            </span>
            <input
              type="number"
              className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
              placeholder={getPayRegion(profile.payRegion).salaryHint.split("–")[0]?.trim()}
              value={profile.salaryMin ?? ""}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  salaryMin: e.target.value ? Number(e.target.value) : null,
                })
              }
            />
          </label>
          <label className="block text-sm">
            <span className="text-stone-600">
              Max salary (annual, {getPayRegion(profile.payRegion).currency})
            </span>
            <input
              type="number"
              className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
              placeholder={
                getPayRegion(profile.payRegion).salaryHint.split("–")[1]?.trim() ??
                getPayRegion(profile.payRegion).salaryHint
              }
              value={profile.salaryMax ?? ""}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  salaryMax: e.target.value ? Number(e.target.value) : null,
                })
              }
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="text-stone-600">Years of experience</span>
            <input
              type="number"
              className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
              value={profile.experienceYears ?? ""}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  experienceYears: e.target.value ? Number(e.target.value) : null,
                })
              }
            />
          </label>
          <label className="block text-sm">
            <span className="text-stone-600">Seniority band</span>
            <select
              className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
              value={profile.seniorityBand ?? "mid"}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  seniorityBand: e.target.value as SeniorityBand,
                })
              }
            >
              {SENIORITY_BANDS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm text-stone-600">Job feeds</legend>
          <p className="text-xs text-stone-500">
            Unofficial feeds (Foundit, LinkedIn, Indeed, Glassdoor) may break or block server
            requests. Partial results still show if some feeds succeed.
          </p>
          {JOB_FEEDS.map((feed) => {
            const enabled = (profile.jobFeeds ?? "remotive,arbeitnow,remoteok")
              .split(",")
              .includes(feed.id);
            return (
              <label key={feed.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => {
                    const current = new Set(
                      (profile.jobFeeds ?? "remotive,arbeitnow,remoteok").split(",").filter(Boolean),
                    );
                    if (e.target.checked) current.add(feed.id);
                    else current.delete(feed.id);
                    setProfile({
                      ...profile,
                      jobFeeds: [...current].join(",") || "remotive",
                    });
                  }}
                />
                {feed.label}
              </label>
            );
          })}
        </fieldset>

        <label className="block text-sm">
          <span className="text-stone-600">Keywords to prioritize (comma-separated)</span>
          <input
            className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
            value={profile.keywordsBoost ?? ""}
            onChange={(e) => setProfile({ ...profile, keywordsBoost: e.target.value })}
          />
        </label>

        <label className="block text-sm">
          <span className="text-stone-600">Keywords to avoid</span>
          <input
            className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2"
            value={profile.keywordsBlock ?? ""}
            onChange={(e) => setProfile({ ...profile, keywordsBlock: e.target.value })}
          />
        </label>

        <Button type="submit" size="lg" disabled={saving} className="btn-shimmer">
          {saving ? "Saving…" : "Save preferences"}
        </Button>
      </form>
    </div>
  );
}
