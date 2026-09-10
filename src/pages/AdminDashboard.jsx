import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard, LogOut, ExternalLink, Plus, Trash2, RotateCcw, Download, Upload, Cloud, Save, CheckCircle,
} from "lucide-react";
import { useContent } from "../context/ContentContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { supabase } from "../lib/supabaseClient.js";
import { ADMIN_PASSWORD } from "../config.js";
import ImageUploader from "../components/admin/ImageUploader.jsx";
import GalleryUploader from "../components/admin/GalleryUploader.jsx";
import VideoUploader from "../components/admin/VideoUploader.jsx";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";

const TABS = [
  "Site & Hero",
  "Idols",
  "Nimarjanam",
  "Laddu Auction",
  "The Gang",
  "Members",
  "Donate",
  "Find Us",
  "Messages",
  "Settings",
];

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-maroon-700">{label}</span>
      {children}
    </label>
  );
}
const inputCls =
  "mt-1 w-full rounded-lg border border-maroon-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-saffron-400";

function Card({ children, onRemove }) {
  return (
    <div className="relative bg-white border border-maroon-100 rounded-xl p-4 space-y-3">
      {onRemove && (
        <button
          onClick={onRemove}
          className="absolute top-3 right-3 text-maroon-400 hover:text-red-600"
          title="Remove"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
      {children}
    </div>
  );
}

function AddButton({ onClick, children }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-maroon-800 text-white text-sm font-medium hover:bg-maroon-900"
    >
      <Plus className="w-4 h-4" /> {children}
    </button>
  );
}

export default function AdminDashboard() {
  const { content, userEdit, resetToDefaults, migrateLocalToSupabase } = useContent();
  const { logout } = useAuth();
  const [tab, setTab] = useState(TABS[0]);

  // All mutations go through userEdit() which does read-modify-write against
  // Supabase (not the stale local state). This prevents concurrent edits from
  // other open tabs from being clobbered.
  const set = (path, value) =>
    userEdit((latest) => {
      const keys = path.split(".");
      let o = latest;
      for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
      o[keys[keys.length - 1]] = value;
    });

  const setArrayItem = (arrPath, idx, key, value) =>
    userEdit((latest) => {
      const keys = arrPath.split(".");
      let o = latest;
      for (const k of keys) o = o[k];
      o[idx][key] = value;
    });

  const addArrayItem = (arrPath, item) =>
    userEdit((latest) => {
      const keys = arrPath.split(".");
      let o = latest;
      for (const k of keys) o = o[k];
      o.push(item);
    });

  const removeArrayItem = (arrPath, idx) =>
    userEdit((latest) => {
      const keys = arrPath.split(".");
      let o = latest;
      for (const k of keys) o = o[k];
      o.splice(idx, 1);
    });

  const uid = (p) => `${p}-${Date.now()}`;

  return (
    <div className="min-h-screen bg-maroon-50/50">
      <header className="bg-white border-b border-maroon-100 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-display font-bold text-maroon-800">
            <LayoutDashboard className="w-5 h-5" /> Admin Dashboard
          </div>
          <div className="flex items-center gap-4">
            <Link to="/" target="_blank" className="text-sm text-maroon-700 hover:text-maroon-900 inline-flex items-center gap-1">
              View site <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button onClick={logout} className="text-sm text-maroon-700 hover:text-maroon-900 inline-flex items-center gap-1">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8 grid lg:grid-cols-[220px_1fr] gap-8">
        <nav className="space-y-1">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition ${
                tab === t ? "bg-maroon-800 text-white" : "text-maroon-700 hover:bg-maroon-100"
              }`}
            >
              {t}
            </button>
          ))}
        </nav>

        <div className="space-y-6">
          {tab === "Site & Hero" && (
            <div className="space-y-4">
              <Card>
                <h3 className="font-semibold text-maroon-900">Site identity</h3>
                <Field label="Group name">
                  <input className={inputCls} value={content.site.name} onChange={(e) => set("site.name", e.target.value)} />
                </Field>
                <ImageUploader label="Logo" value={content.site.logo} onChange={(v) => set("site.logo", v)} />
                <Field label="Instagram URL">
                  <input className={inputCls} value={content.site.instagram} onChange={(e) => set("site.instagram", e.target.value)} />
                </Field>
              </Card>

              <Card>
                <h3 className="font-semibold text-maroon-900">Hero section</h3>
                <Field label="Location line">
                  <input className={inputCls} value={content.hero.locationLine} onChange={(e) => set("hero.locationLine", e.target.value)} />
                </Field>
                <Field label="Kicker text">
                  <input className={inputCls} value={content.hero.kicker} onChange={(e) => set("hero.kicker", e.target.value)} />
                </Field>
                <Field label="Tagline">
                  <textarea className={inputCls} rows={3} value={content.hero.tagline} onChange={(e) => set("hero.tagline", e.target.value)} />
                </Field>
                <ImageUploader label="Background image" value={content.hero.bgImage} onChange={(v) => set("hero.bgImage", v)} />
                <Field label="Countdown target date & time">
                  <input
                    type="datetime-local"
                    className={inputCls}
                    value={content.hero.eventDateISO?.slice(0, 16)}
                    onChange={(e) => set("hero.eventDateISO", e.target.value)}
                  />
                </Field>
                <Field label="Countdown caption">
                  <input className={inputCls} value={content.hero.eventLabel} onChange={(e) => set("hero.eventLabel", e.target.value)} />
                </Field>
              </Card>
            </div>
          )}

          {tab === "Idols" && (
            <div className="space-y-4">
              {content.idols.map((idol, i) => (
                <Card key={idol.id} onRemove={() => removeArrayItem("idols", i)}>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field label="Year">
                      <input className={inputCls} value={idol.year} onChange={(e) => setArrayItem("idols", i, "year", e.target.value)} />
                    </Field>
                    <Field label="Date">
                      <input className={inputCls} value={idol.date} onChange={(e) => setArrayItem("idols", i, "date", e.target.value)} />
                    </Field>
                  </div>
                  <Field label="Idol donated by">
                    <input className={inputCls} value={idol.donor} onChange={(e) => setArrayItem("idols", i, "donor", e.target.value)} />
                  </Field>
                  <Field label="Status">
                    <select
                      className={inputCls}
                      value={idol.status}
                      onChange={(e) => setArrayItem("idols", i, "status", e.target.value)}
                    >
                      <option value="past">Past</option>
                      <option value="upcoming">Upcoming</option>
                    </select>
                  </Field>
                  <ImageUploader label="Cover photo" value={idol.coverImage} onChange={(v) => setArrayItem("idols", i, "coverImage", v)} />
                  <div>
                    <p className="text-sm font-medium text-maroon-700 mb-2">Gallery photos (shown when visitors click "View gallery")</p>
                    <GalleryUploader value={idol.images} onChange={(v) => setArrayItem("idols", i, "images", v)} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-maroon-700 mb-2">Album videos</p>
                    <VideoUploader value={idol.videos || []} onChange={(v) => setArrayItem("idols", i, "videos", v)} />
                  </div>
                </Card>
              ))}
              <AddButton
                onClick={() =>
                  addArrayItem("idols", {
                    id: uid("idol"),
                    year: "",
                    date: "",
                    donor: "",
                    status: "past",
                    coverImage: "",
                    images: [],
                    videos: [],
                  })
                }
              >
                Add idol year
              </AddButton>
            </div>
          )}

          {tab === "Nimarjanam" && (
            <div className="space-y-4">
              {content.nimarjanam.map((n, i) => (
                <Card key={n.id} onRemove={() => removeArrayItem("nimarjanam", i)}>
                  <Field label="Year">
                    <input className={inputCls} value={n.year} onChange={(e) => setArrayItem("nimarjanam", i, "year", e.target.value)} />
                  </Field>
                  <Field label="Note">
                    <input className={inputCls} value={n.note} onChange={(e) => setArrayItem("nimarjanam", i, "note", e.target.value)} />
                  </Field>
                  <ImageUploader label="Cover photo" value={n.coverImage} onChange={(v) => setArrayItem("nimarjanam", i, "coverImage", v)} />
                  <div>
                    <p className="text-sm font-medium text-maroon-700 mb-2">Album photos</p>
                    <GalleryUploader value={n.images} onChange={(v) => setArrayItem("nimarjanam", i, "images", v)} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-maroon-700 mb-2">Album videos</p>
                    <VideoUploader value={n.videos || []} onChange={(v) => setArrayItem("nimarjanam", i, "videos", v)} />
                  </div>
                </Card>
              ))}
              <AddButton
                onClick={() =>
                  addArrayItem("nimarjanam", { id: uid("nim"), year: "", note: "", coverImage: "", images: [], videos: [] })
                }
              >
                Add nimarjanam year
              </AddButton>
            </div>
          )}

          {tab === "Laddu Auction" && (
            <div className="space-y-4">
              {content.auctions.map((a, i) => (
                <Card key={a.id} onRemove={() => removeArrayItem("auctions", i)}>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field label="Year">
                      <input className={inputCls} value={a.year} onChange={(e) => setArrayItem("auctions", i, "year", e.target.value)} />
                    </Field>
                    <Field label="Winning amount">
                      <input className={inputCls} value={a.amount} onChange={(e) => setArrayItem("auctions", i, "amount", e.target.value)} />
                    </Field>
                  </div>
                  <Field label="Won by">
                    <input className={inputCls} value={a.wonBy} onChange={(e) => setArrayItem("auctions", i, "wonBy", e.target.value)} />
                  </Field>
                  <Field label="Description">
                    <textarea className={inputCls} rows={3} value={a.description} onChange={(e) => setArrayItem("auctions", i, "description", e.target.value)} />
                  </Field>
                  <ImageUploader label="Photo" value={a.coverImage} onChange={(v) => setArrayItem("auctions", i, "coverImage", v)} />
                </Card>
              ))}
              <AddButton
                onClick={() =>
                  addArrayItem("auctions", {
                    id: uid("auc"),
                    year: "",
                    amount: "",
                    wonBy: "",
                    coverImage: "",
                    description: "",
                  })
                }
              >
                Add auction year
              </AddButton>
            </div>
          )}

          {tab === "The Gang" && (
            <div className="space-y-4">
              <Card>
                <p className="text-sm font-medium text-maroon-700 mb-2">Group photos</p>
                <GalleryUploader value={content.gang} onChange={(v) => set("gang", v)} />
              </Card>
              <Card>
                <p className="text-sm font-medium text-maroon-700 mb-2">Group videos</p>
                <VideoUploader value={content.gangVideos || []} onChange={(v) => set("gangVideos", v)} />
              </Card>
            </div>
          )}

          {tab === "Members" && (
            <div className="space-y-4">
              {content.members.map((m, i) => (
                <Card key={m.id} onRemove={() => removeArrayItem("members", i)}>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field label="Name">
                      <input className={inputCls} value={m.name} onChange={(e) => setArrayItem("members", i, "name", e.target.value)} />
                    </Field>
                    <Field label="Role">
                      <input className={inputCls} value={m.role} onChange={(e) => setArrayItem("members", i, "role", e.target.value)} />
                    </Field>
                  </div>
                  <ImageUploader label="Photo" value={m.photo} onChange={(v) => setArrayItem("members", i, "photo", v)} />
                </Card>
              ))}
              <AddButton onClick={() => addArrayItem("members", { id: uid("m"), name: "", role: "", photo: "" })}>
                Add member
              </AddButton>
            </div>
          )}

          {tab === "Donate" && (
            <Card>
              <ImageUploader label="UPI QR code image" value={content.donate.qrImage} onChange={(v) => set("donate.qrImage", v)} />
              <Field label="UPI ID">
                <input className={inputCls} value={content.donate.upiId} onChange={(e) => set("donate.upiId", e.target.value)} />
              </Field>
              <Field label="Supported apps (comma separated)">
                <input
                  className={inputCls}
                  value={content.donate.apps.join(", ")}
                  onChange={(e) => set("donate.apps", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
                />
              </Field>
              <Field label="What donations fund (comma separated)">
                <input
                  className={inputCls}
                  value={content.donate.purposes.join(", ")}
                  onChange={(e) => set("donate.purposes", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
                />
              </Field>
            </Card>
          )}

          {tab === "Find Us" && (
            <Card>
              <Field label="Heading (e.g. village, PIN code)">
                <input className={inputCls} value={content.contact.heading} onChange={(e) => set("contact.heading", e.target.value)} />
              </Field>
              <Field label="Address lines (comma separated)">
                <input
                  className={inputCls}
                  value={content.contact.addressLines.join(", ")}
                  onChange={(e) => set("contact.addressLines", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
                />
              </Field>
              <Field label="Google Maps link">
                <input className={inputCls} value={content.contact.mapLink} onChange={(e) => set("contact.mapLink", e.target.value)} />
              </Field>
              <Field label="Phone numbers (comma separated)">
                <input
                  className={inputCls}
                  value={content.contact.phones.join(", ")}
                  onChange={(e) => set("contact.phones", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
                />
              </Field>
              <Field label="Email">
                <input className={inputCls} value={content.contact.email} onChange={(e) => set("contact.email", e.target.value)} />
              </Field>
            </Card>
          )}

          {tab === "Messages" && <MessagesPanel />}

          {tab === "Settings" && <SettingsPanel content={content} setContent={setContent} resetToDefaults={resetToDefaults} migrateLocalToSupabase={migrateLocalToSupabase} />}
        </div>
      </div>
    </div>
  );
}

function MessagesPanel() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadMessages() {
      const { data, error: loadError } = await supabase.functions.invoke("messages", {
        body: { action: "list", adminPassword: ADMIN_PASSWORD },
      });
      if (cancelled) return;

      if (loadError) {
        setError("Unable to load messages. Please try again.");
      } else {
        setMessages(data?.messages ?? []);
      }
      setLoading(false);
    }

    loadMessages();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Card>
      <h3 className="font-semibold text-maroon-900">Advice / concern submissions</h3>
      {loading ? (
        <p className="text-sm text-maroon-500">Loading messages...</p>
      ) : error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : messages.length === 0 ? (
        <p className="text-sm text-maroon-500">No messages yet.</p>
      ) : (
        <div className="space-y-3">
          {messages.map((item) => (
            <div key={item.id} className="border border-maroon-100 rounded-lg p-3">
              <p className="text-sm font-medium text-maroon-800">{item.email}</p>
              <p className="text-xs text-maroon-400">
                {new Date(item.created_at).toLocaleString()}
              </p>
              <p className="text-sm text-maroon-700 mt-1 whitespace-pre-wrap">{item.message}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function SettingsPanel({ content, setContent, resetToDefaults, migrateLocalToSupabase }) {
  const [migration, setMigration] = useState(null); // { current, total, done }
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState("idle"); // "idle" | "saving" | "success" | "error"
  const [saveMessage, setSaveMessage] = useState("");

  const saveToSupabase = async () => {
    setSaving(true);
    setSaveStatus("idle");
    setSaveMessage("");

    const settings = {
      site_name: content.site.name,
      site_logo: content.site.logo,
      site_instagram: content.site.instagram,
      hero_location_line: content.hero.locationLine,
      hero_kicker: content.hero.kicker,
      hero_tagline: content.hero.tagline,
      hero_bg_image: content.hero.bgImage,
      hero_event_date_iso: content.hero.eventDateISO,
      hero_event_label: content.hero.eventLabel,
    };

    try {
      const res = await fetch(
        "https://iqdpudqmbtgxsfgaxbip.supabase.co/functions/v1/save-settings",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            adminPassword: "Vinnu7780",
            entries: settings,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Save failed");
      }

      setSaveStatus("success");
      setSaveMessage(`✓ Saved ${Object.keys(settings).length} settings to Supabase`);
    } catch (err) {
      setSaveStatus("error");
      setSaveMessage("✗ " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "site-content-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        userEdit((latest) => {
          // Merge imported JSON on top of the fresh Supabase data
          Object.assign(latest, parsed);
        });
        alert("Content imported successfully.");
      } catch {
        alert("That file could not be read as valid JSON.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const migrateToCloudinary = async () => {
    if (!confirm("This will upload all base64 images to Cloudinary. Continue?")) return;

    // Walk the content tree, collecting base64 image field values (not references).
    // Each entry is { path: string, value: string }.
    const entries = [];
    const walk = (node, path) => {
      if (Array.isArray(node)) {
        node.forEach((item, idx) => walk(item, `${path}[${idx}]`));
      } else if (node && typeof node === "object") {
        for (const [key, val] of Object.entries(node)) {
          if (typeof val === "string" && val.startsWith("data:image")) {
            entries.push({ path: `${path}.${key}`, value: val });
          } else if (val && typeof val === "object") {
            walk(val, `${path}.${key}`);
          }
        }
      }
    };
    walk(content, "content");

    if (entries.length === 0) {
      alert("No base64 images found — everything is already migrated!");
      return;
    }

    setMigration({ current: 0, total: entries.length, done: false });

    // Upload sequentially, collecting the { path, url } results.
    const migrated = [];
    for (let i = 0; i < entries.length; i++) {
      const { path, value } = entries[i];
      setMigration((p) => ({ ...p, current: i + 1 }));
      try {
        const url = await uploadToCloudinary(dataUrlToFile(value));
        migrated.push({ path, url });
      } catch (err) {
        console.error(`Failed to migrate image: ${path}`, err);
      }
    }

    // Apply all migrations via userEdit so we re-fetch latest from Supabase first,
    // then patch only the migrated paths, then save back.
    await userEdit((latest) => {
      for (const { path, url } of migrated) {
        const keys = path.split(".").filter(Boolean);
        let o = latest;
        for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
        o[keys[keys.length - 1]] = url;
      }
    });

    setMigration({ current: entries.length, total: entries.length, done: true });
  };

  return (
    <div className="space-y-4">
      <Card>
        <h3 className="font-semibold text-maroon-900">Backup & restore</h3>
        <p className="text-sm text-maroon-500">
          Everything you edit lives in this browser's local storage. Export a backup regularly, especially
          before clearing browser data or switching devices.
        </p>
        <div className="flex gap-3">
          <button onClick={exportJson} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-maroon-800 text-white text-sm font-medium hover:bg-maroon-900">
            <Download className="w-4 h-4" /> Export backup
          </button>
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-maroon-100 text-maroon-800 text-sm font-medium hover:bg-maroon-200 cursor-pointer">
            <Upload className="w-4 h-4" /> Import backup
            <input type="file" accept="application/json" className="hidden" onChange={importJson} />
          </label>
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold text-maroon-900">Reset</h3>
        <p className="text-sm text-maroon-500">This replaces all content with the original placeholder content. Export a backup first!</p>
        <button
          onClick={() => confirm("This will erase all edits on this device. Continue?") && resetToDefaults()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-50 text-red-700 text-sm font-medium hover:bg-red-100"
        >
          <RotateCcw className="w-4 h-4" /> Reset to defaults
        </button>
      </Card>

      <Card>
        <h3 className="font-semibold text-maroon-900">Migrate photos to Cloudinary</h3>
        <p className="text-sm text-maroon-500">
          Replaces all base64 image data stored in localStorage with Cloudinary URLs. Saves localStorage
          space and improves page load times. Safe to re-run — already-uploaded images are skipped.
        </p>
        {migration?.done ? (
          <div className="mt-3 px-4 py-3 rounded-lg bg-green-50 border border-green-200 text-green-800 text-sm font-medium">
            ✓ Migration complete! All images are now on Cloudinary.
          </div>
        ) : migration ? (
          <div className="mt-3">
            <div className="flex items-center justify-between text-sm text-maroon-600 mb-1.5">
              <span>Migrating {migration.current} / {migration.total}...</span>
              <span>{Math.round((migration.current / migration.total) * 100)}%</span>
            </div>
            <div className="h-2 rounded-full bg-maroon-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-maroon-600 to-teal-500 transition-all duration-200"
                style={{ width: `${(migration.current / migration.total) * 100}%` }}
              />
            </div>
          </div>
        ) : (
          <button
            onClick={migrateToCloudinary}
            className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700"
          >
            <Cloud className="w-4 h-4" /> Migrate photos to Cloudinary
          </button>
        )}
      </Card>

      <Card>
        <h3 className="font-semibold text-maroon-900">Save to Supabase</h3>
        <p className="text-sm text-maroon-500">
          Save site settings (name, logo, social links, hero text) to the cloud so they persist across devices and sessions.
        </p>
        <div className="mt-4">
          <button
            onClick={saveToSupabase}
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-maroon-800 hover:bg-maroon-900 text-white text-sm font-medium rounded-full transition shadow-sm disabled:opacity-60"
          >
            {saving ? (
              <>
                <Save className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : saveStatus === "success" ? (
              <>
                <CheckCircle className="w-4 h-4 text-green-400" />
                Saved!
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save to Supabase
              </>
            )}
          </button>
          {saveMessage && (
            <p
              className={`mt-2 text-sm text-center font-medium ${
                saveStatus === "success"
                  ? "text-green-600"
                  : saveStatus === "error"
                  ? "text-red-600"
                  : "text-maroon-600"
              }`}
            >
              {saveMessage}
            </p>
          )}
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold text-maroon-900">Migrate local data to Supabase</h3>
        <p className="text-sm text-maroon-500">
          If you have edited content in this browser before, you can migrate it to Supabase now so it becomes available on all devices.
        </p>
        <div className="mt-4">
          <button
            onClick={async () => {
              const result = await migrateLocalToSupabase();
              setSaveStatus(result.success ? "success" : "error");
              setSaveMessage(result.message);
              if (result.success) {
                // Reload content from Supabase to ensure we have the latest
                const { data } = await supabase
                  .from("site_content")
                  .select("data")
                  .eq("id", 1)
                  .maybeSingle();
                if (data?.data) {
                  setContent(data.data);
                }
              }
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-full transition shadow-sm"
          >
            <Cloud className="w-4 h-4" /> Migrate local data to Supabase
          </button>
        </div>
      </Card>
    </div>
  );
}

/**
 * Convert a base64 data URL to a File-like object for upload.
 */
function dataUrlToFile(dataUrl) {
  const arr = dataUrl.split(",");
  const mime = arr[0].match(/:(.*?);/)?.[1] || "image/jpeg";
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) u8arr[n] = bstr.charCodeAt(n);
  return new File([u8arr], "upload.jpg", { type: mime });
}
