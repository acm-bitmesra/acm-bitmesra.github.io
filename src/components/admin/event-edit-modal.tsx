"use client";

import * as React from "react";
import {
  Pencil,
  X,
  Calendar,
  Clock,
  MapPin,
  Globe,
  Sparkles,
  Trophy,
  Users,
  Check,
  Loader2,
  ExternalLink,
  Image as ImageIcon,
  Save,
  AlertCircle,
  Tag,
} from "lucide-react";
import { updateChapterEventAction } from "@/db/mutations/events";

export interface EventItem {
  id: string;
  slug: string;
  title: string;
  tagline?: string | null;
  description: string;
  category: "HACKATHON" | "CONTEST" | "WORKSHOP" | "TECH_TALK" | "FLAGSHIP";
  status: "UPCOMING" | "ONGOING" | "PAST" | "ARCHIVED";
  startDate: Date;
  endDate?: Date | null;
  location: string;
  isOnline: boolean;
  registrationUrl?: string | null;
  bannerUrl?: string | null;
  featured: boolean;
  maxParticipants?: number | null;
  prizes?: string | null;
  tags: string[];
  registrationCount?: number;
}

interface EventEditModalProps {
  event: EventItem;
  onClose: () => void;
  onSaved: () => void;
}

function toDatetimeLocal(d?: Date | string | null): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  if (isNaN(date.getTime())) return "";
  const pad = (n: number) => n.toString().padStart(2, "0");
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function EventEditModal({ event, onClose, onSaved }: EventEditModalProps) {
  // Form states
  const [title, setTitle] = React.useState(event.title);
  const [slug, setSlug] = React.useState(event.slug);
  const [tagline, setTagline] = React.useState(event.tagline || "");
  const [category, setCategory] = React.useState<EventItem["category"]>(event.category);
  const [status, setStatus] = React.useState<EventItem["status"]>(event.status);
  const [startDate, setStartDate] = React.useState(toDatetimeLocal(event.startDate));
  const [endDate, setEndDate] = React.useState(toDatetimeLocal(event.endDate));
  const [location, setLocation] = React.useState(event.location);
  const [isOnline, setIsOnline] = React.useState(event.isOnline);
  const [registrationUrl, setRegistrationUrl] = React.useState(event.registrationUrl || "");
  const [bannerUrl, setBannerUrl] = React.useState(event.bannerUrl || "");

  // Capacity states: unlimited vs specific number
  const isCurrentlyUnlimited = event.maxParticipants === null || event.maxParticipants === undefined || event.maxParticipants <= 0;
  const [isUnlimited, setIsUnlimited] = React.useState(isCurrentlyUnlimited);
  const [capacity, setCapacity] = React.useState(
    !isCurrentlyUnlimited && event.maxParticipants ? String(event.maxParticipants) : ""
  );

  const [prizes, setPrizes] = React.useState(event.prizes || "");
  const [tagsInput, setTagsInput] = React.useState(
    Array.isArray(event.tags) ? event.tags.join(", ") : ""
  );
  const [description, setDescription] = React.useState(event.description);
  const [featured, setFeatured] = React.useState(Boolean(event.featured));

  const [saving, setSaving] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  // Close on Escape key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMessage("Event Title is required.");
      return;
    }
    if (!slug.trim()) {
      setErrorMessage("URL Slug is required.");
      return;
    }
    if (!startDate) {
      setErrorMessage("Start Date and Time is required.");
      return;
    }
    if (!location.trim()) {
      setErrorMessage("Location / Venue is required.");
      return;
    }
    if (!description.trim()) {
      setErrorMessage("Description is required.");
      return;
    }

    setSaving(true);
    setErrorMessage(null);

    try {
      const parsedTags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const maxParticipantsValue = isUnlimited
        ? null
        : capacity.trim() && !isNaN(Number(capacity)) && Number(capacity) > 0
        ? Number(capacity)
        : null;

      await updateChapterEventAction(event.id, {
        title: title.trim(),
        slug: slug.trim(),
        tagline: tagline.trim() || null,
        category,
        status,
        startDate,
        endDate: endDate ? endDate : null,
        location: location.trim(),
        isOnline,
        registrationUrl: registrationUrl.trim() || null,
        bannerUrl: bannerUrl.trim() || null,
        maxParticipants: maxParticipantsValue,
        prizes: prizes.trim() || null,
        tags: parsedTags,
        description: description.trim(),
        featured,
      });

      onSaved();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update event.";
      setErrorMessage(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden font-sans">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4.5 bg-zinc-900/70 shrink-0">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-[#E31B23] uppercase tracking-wider">
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit Chapter Event</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <span className="truncate max-w-md sm:max-w-xl">{event.title}</span>
              <a
                href={`/events/${event.slug}`}
                target="_blank"
                rel="noreferrer"
                className="text-zinc-500 hover:text-white transition-colors"
                title="Open Public Event Page"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            title="Close editor"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form id="event-edit-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMessage && (
            <div className="p-3.5 rounded-xl border border-red-800/80 bg-red-950/40 text-red-300 text-xs font-mono flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Section 1: General Details */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-800 text-xs font-mono text-zinc-400 uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5 text-red-400" />
              <span>1. Basic Details</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-mono text-zinc-300 flex items-center gap-1">
                  <span>Event Title *</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Cybersecurity & Ethical Hacking Workshop 2026"
                  className="w-full px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500 font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-300 flex items-center justify-between">
                  <span>URL Slug *</span>
                  <span className="text-[10px] text-zinc-500 font-mono">/events/[slug]</span>
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. cybersecurity-workshop-2026"
                  className="w-full px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-300">Tagline / Subtitle</label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g. In-person opening + hands-on hybrid labs"
                  className="w-full px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500 font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-300">Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as EventItem["category"])}
                  className="w-full px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500 font-mono"
                >
                  <option value="HACKATHON">Hackathon (Hack-A-Bit)</option>
                  <option value="CONTEST">Coding Contest (CQM / CodeZilla)</option>
                  <option value="WORKSHOP">Workshop / Intensive Hands-on</option>
                  <option value="TECH_TALK">Tech Talk / Expert Session</option>
                  <option value="FLAGSHIP">Flagship Chapter Event</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-300">Status *</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as EventItem["status"])}
                  className="w-full px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500 font-mono"
                >
                  <option value="UPCOMING">Upcoming (Registration active or opening)</option>
                  <option value="ONGOING">Ongoing / Live Now</option>
                  <option value="PAST">Past Archive</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Timing & Venue */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-800 text-xs font-mono text-zinc-400 uppercase tracking-wider">
              <Calendar className="h-3.5 w-3.5 text-blue-400" />
              <span>2. Timing, Venue & Format</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-300 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-zinc-400" />
                  <span>Start Date & Time *</span>
                </label>
                <input
                  type="datetime-local"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-300 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-zinc-400" />
                  <span>End Date & Time (optional)</span>
                </label>
                <input
                  type="datetime-local"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-300 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                  <span>Location / Venue *</span>
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. CAT Hall · In-Person & Online Hybrid, BIT Mesra"
                  className="w-full px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500 font-sans"
                />
              </div>

              <div className="flex items-center gap-3 pt-6">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isOnline}
                    onChange={(e) => setIsOnline(e.target.checked)}
                    className="h-4 w-4 rounded bg-zinc-900 border-zinc-700 text-red-600 focus:ring-0 cursor-pointer"
                  />
                  <span className="text-xs font-mono text-zinc-200">
                    Online / Hybrid format (has remote participation)
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Section 3: Capacity & Registration Details */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-800 text-xs font-mono text-zinc-400 uppercase tracking-wider">
              <Users className="h-3.5 w-3.5 text-emerald-400" />
              <span>3. Registration Limit & Capacity</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 p-3.5 rounded-xl border border-zinc-800 bg-zinc-900/40">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono text-zinc-300 font-semibold">
                    Registration Limit / Seat Cap
                  </label>
                  <label className="flex items-center gap-1.5 text-xs font-mono text-emerald-400 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isUnlimited}
                      onChange={(e) => {
                        setIsUnlimited(e.target.checked);
                        if (e.target.checked) setCapacity("");
                      }}
                      className="h-3.5 w-3.5 rounded bg-zinc-900 border-zinc-700 text-emerald-500 focus:ring-0 cursor-pointer"
                    />
                    <span>Unlimited (No Limit)</span>
                  </label>
                </div>

                {!isUnlimited ? (
                  <div className="space-y-1">
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      value={capacity}
                      onChange={(e) => setCapacity(e.target.value)}
                      placeholder="e.g. 100, 250"
                      className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500 font-mono"
                    />
                    <p className="text-[11px] text-zinc-500 font-mono">
                      Registration closes automatically once active registrations reach this number.
                    </p>
                  </div>
                ) : (
                  <div className="py-2 text-xs font-mono text-emerald-400/90 flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>Unlimited registrations enabled. No seat cap will be enforced.</span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-300 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-zinc-400" />
                  <span>Custom Registration URL (optional)</span>
                </label>
                <input
                  type="text"
                  value={registrationUrl}
                  onChange={(e) => setRegistrationUrl(e.target.value)}
                  placeholder="e.g. /events/cybersecurity-workshop-2026 or external form"
                  className="w-full px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500 font-mono"
                />
                <p className="text-[11px] text-zinc-500 font-mono">
                  Leave default or internal path for native one-click registrations.
                </p>
              </div>
            </div>
          </div>

          {/* Section 4: Media, Branding & Highlights */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-800 text-xs font-mono text-zinc-400 uppercase tracking-wider">
              <ImageIcon className="h-3.5 w-3.5 text-purple-400" />
              <span>4. Media & Badging</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-300">Banner / Cover Image URL</label>
                <input
                  type="text"
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  placeholder="https://... or /images/events/..."
                  className="w-full px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500 font-mono"
                />
              </div>

              <div className="flex items-center gap-3 pt-4 sm:pt-6">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="h-4 w-4 rounded bg-zinc-900 border-zinc-700 text-yellow-500 focus:ring-0 cursor-pointer"
                  />
                  <span className="text-xs font-mono text-zinc-200">
                    Feature on Homepage Hero & Events Portal Banner
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Section 5: Rewards & Topics */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-800 text-xs font-mono text-zinc-400 uppercase tracking-wider">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              <span>5. Rewards & Topics</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-300">Prizes / Perks Summary</label>
                <input
                  type="text"
                  value={prizes}
                  onChange={(e) => setPrizes(e.target.value)}
                  placeholder="e.g. Certificates, Swag Bags, CTF Bounty Pool"
                  className="w-full px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500 font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono text-zinc-300 flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-zinc-400" />
                  <span>Tags (comma-separated)</span>
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="e.g. Cybersecurity, Ethical Hacking, OWASP, Linux, CTF"
                  className="w-full px-3.5 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Section 6: Description */}
          <div className="space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800 text-xs font-mono text-zinc-400 uppercase tracking-wider">
              <span>6. Full Event Description *</span>
              <span className="text-[10px] text-zinc-500">Supports multi-paragraph text & markdown</span>
            </div>

            <textarea
              required
              rows={7}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide complete event details, itinerary, prerequisites, and instructions..."
              className="w-full p-3.5 rounded-lg bg-zinc-900 border border-zinc-800 text-sm text-white focus:outline-none focus:border-red-500 font-sans leading-relaxed"
            />
          </div>
        </form>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-zinc-800 px-6 py-4 bg-zinc-900/60 shrink-0">
          <div className="text-xs font-mono text-zinc-400 flex items-center gap-2">
            <span>Current Registrations:</span>
            <span className="font-semibold text-white">
              {event.registrationCount ?? 0}
            </span>
            <span>·</span>
            <span>Capacity:</span>
            <span className={isUnlimited ? "text-emerald-400 font-semibold" : "text-zinc-200"}>
              {isUnlimited ? "Unlimited" : `${capacity || "Not set"}`}
            </span>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-mono transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              form="event-edit-form"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#E31B23] hover:bg-red-600 text-white text-xs font-mono font-medium disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save All Changes</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
