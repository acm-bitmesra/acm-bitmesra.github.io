"use client";

import * as React from "react";
import { Settings, Save, Check, Loader2 } from "lucide-react";

interface ExamSettingsFormProps {
  initialExam: any;
}

export function ExamSettingsForm({ initialExam }: ExamSettingsFormProps) {
  const [formData, setFormData] = React.useState({
    title: initialExam?.title || "Cyber Warrior 360",
    description: initialExam?.description || "",
    durationMinutes: initialExam?.durationMinutes || 90,
    totalMarks: initialExam?.totalMarks || 100,
    passingMarks: initialExam?.passingMarks || 40,
    status: initialExam?.status || "PUBLISHED",
    isNegativeMarking: initialExam?.isNegativeMarking || false,
    fullscreenRequired: initialExam?.fullscreenRequired !== false,
    webcamRequired: initialExam?.webcamRequired !== false,
  });

  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/cyber-warrior/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId: initialExam?.id || "cyber-warrior-360-assessment",
          settings: formData,
        }),
      });

      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }
    } catch (e) {
      console.error("Save error:", e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6 font-mono text-xs">
      <div className="rounded-xl border border-zinc-800/80 bg-zinc-950 p-6 space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider border-b border-zinc-800 pb-3">
          Exam Session Configuration
        </h3>

        <div className="space-y-1.5">
          <label className="text-zinc-400 font-semibold">Assessment Title</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-white font-sans focus:outline-none focus:border-red-500"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-zinc-400 font-semibold">Description</label>
          <textarea
            rows={3}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-white font-sans focus:outline-none focus:border-red-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-zinc-400 font-semibold">Duration (Minutes)</label>
            <input
              type="number"
              value={formData.durationMinutes}
              onChange={(e) => setFormData({ ...formData, durationMinutes: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-white font-mono focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-zinc-400 font-semibold">Total Marks</label>
            <input
              type="number"
              value={formData.totalMarks}
              onChange={(e) => setFormData({ ...formData, totalMarks: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-white font-mono focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-zinc-400 font-semibold">Passing Marks</label>
            <input
              type="number"
              value={formData.passingMarks}
              onChange={(e) => setFormData({ ...formData, passingMarks: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-white font-mono focus:outline-none focus:border-red-500"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-zinc-800 space-y-3">
          <h4 className="text-zinc-400 font-semibold uppercase text-[11px]">Proctoring Enforcement</h4>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="fullscreen"
              checked={formData.fullscreenRequired}
              onChange={(e) => setFormData({ ...formData, fullscreenRequired: e.target.checked })}
              className="h-4 w-4 rounded bg-zinc-900 border-zinc-700 text-red-600 focus:ring-0"
            />
            <label htmlFor="fullscreen" className="text-zinc-300">
              Enforce strict fullscreen locking with warning overlay and violation logging
            </label>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="webcam"
              checked={formData.webcamRequired}
              onChange={(e) => setFormData({ ...formData, webcamRequired: e.target.checked })}
              className="h-4 w-4 rounded bg-zinc-900 border-zinc-700 text-red-600 focus:ring-0"
            />
            <label htmlFor="webcam" className="text-zinc-300">
              Enforce periodic automated webcam snapshot captures (randomized 3–6 min intervals)
            </label>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="negative"
              checked={formData.isNegativeMarking}
              onChange={(e) => setFormData({ ...formData, isNegativeMarking: e.target.checked })}
              className="h-4 w-4 rounded bg-zinc-900 border-zinc-700 text-red-600 focus:ring-0"
            />
            <label htmlFor="negative" className="text-zinc-300">
              Enable negative marking for incorrect objective responses
            </label>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end">
        <button
          type="submit"
          disabled={saving}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold font-mono transition-colors ${
            saved
              ? "bg-emerald-600 text-white"
              : "bg-[#E31B23] hover:bg-red-700 text-white"
          }`}
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : saved ? (
            <Check className="h-4 w-4" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>{saved ? "Settings Saved!" : "Save Configuration"}</span>
        </button>
      </div>
    </form>
  );
}

