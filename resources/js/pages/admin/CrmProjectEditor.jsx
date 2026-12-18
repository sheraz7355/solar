import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import {
  Loader2, ArrowLeft, Plus, Trash2, Check, ChevronUp, ChevronDown,
  AlertTriangle, Megaphone, Layers, ClipboardList, FileText, User, MapPin,
  Calendar, Info, ImagePlus, X, Play, CalendarCheck,
} from "lucide-react";
import { CRM_STATUSES, statusMeta } from "../../lib/crmStatus";

const inputCls =
  "w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#d4ff00] focus:ring-2 focus:ring-[#d4ff00]/20 outline-none bg-white";

function IconInput({ icon: Icon, textarea = false, ...props }) {
  const cls =
    "w-full pl-10 pr-3 py-3 rounded-xl border border-gray-200 text-sm focus:border-[#d4ff00] focus:ring-2 focus:ring-[#d4ff00]/20 outline-none bg-white";
  return (
    <div className="relative">
      <Icon className={`absolute left-3.5 ${textarea ? "top-3.5" : "top-1/2 -translate-y-1/2"} w-4 h-4 text-gray-400 pointer-events-none`} />
      {textarea ? <textarea className={cls} {...props} /> : <input className={cls} {...props} />}
    </div>
  );
}

function IconSelect({ icon: Icon, dot, children, ...props }) {
  return (
    <div className="relative">
      {dot ? (
        <span className={`absolute left-4 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full pointer-events-none ${dot}`} />
      ) : (
        <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
      )}
      <select
        className="w-full pl-10 pr-3 py-3 rounded-xl border border-gray-200 text-sm focus:border-[#d4ff00] focus:ring-2 focus:ring-[#d4ff00]/20 outline-none bg-white appearance-none"
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
    </div>
  );
}

function Hint({ children }) {
  return <p className="text-[11px] text-gray-400 mt-1.5 leading-snug">{children}</p>;
}

function CardTitle({ icon: Icon, title, sub, right }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
      <div className="flex items-center gap-3.5 min-w-0">
        <span className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5 text-emerald-600" />
        </span>
        <div className="min-w-0">
          <h3 className="font-black text-[#041a12] text-[15px]">{title}</h3>
          {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

function InfoBanner({ children }) {
  return (
    <div className="flex items-start gap-3 bg-emerald-50/60 border border-emerald-100 rounded-2xl px-4 py-3.5">
      <span className="w-8 h-8 rounded-full bg-white border border-emerald-100 flex items-center justify-center shrink-0">
        <Info className="w-4 h-4 text-emerald-600" />
      </span>
      <p className="text-sm text-gray-600 leading-relaxed pt-1">{children}</p>
    </div>
  );
}

function OutlineButton({ onClick, children }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 bg-white border border-emerald-500 text-emerald-700 hover:bg-emerald-50 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors"
    >
      {children}
    </button>
  );
}

const emptyStage = { name: "", weight: 0, progress: 0, note: "", completed_at: "", media: [] };

// Equal shares that add up to exactly 100 (the first stages take the remainder).
const evenWeights = (list) => {
  if (!list.length) return list;
  const base = Math.floor(100 / list.length);
  const extra = 100 - base * list.length;
  return list.map((s, i) => ({ ...s, weight: base + (i < extra ? 1 : 0) }));
};
const isEven = (list) =>
  list.every((s) => !(Number(s.weight) > 0)) ||
  evenWeights(list).every((s, i) => s.weight === Number(list[i].weight));

const today = () => new Date().toISOString().slice(0, 10);

/* Photos and videos for one stage. Files go to the media library; the stage
   keeps their links. The client sees them in the portal. */
function StageMedia({ media, onChange }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState("");

  const upload = async (files) => {
    setError("");
    const added = [];
    setUploading(files.length);
    for (const file of files) {
      const body = new FormData();
      body.append("file", file);
      try {
        const { data } = await axios.post("/media/upload", body);
        added.push({ url: data.url, type: file.type.startsWith("video") ? "video" : "image", name: file.name });
      } catch (e) {
        const msg = e.response?.data?.errors?.file?.[0] || e.response?.data?.message || "upload failed";
        setError(`${file.name}: ${e.response?.status === 413 ? "file is too large (30 MB max)" : msg}`);
      }
      setUploading((n) => n - 1);
    }
    if (added.length) onChange((prev) => [...prev, ...added]);
  };

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center gap-2">
        {media.map((m, i) => (
          <div key={m.url + i} className="relative w-20 h-20 rounded-xl overflow-hidden bg-gray-200">
            {m.type === "video" ? (
              <>
                <video src={m.url} muted preload="metadata" className="w-full h-full object-cover" />
                <Play className="absolute inset-0 m-auto w-6 h-6 text-white drop-shadow" />
              </>
            ) : (
              <img src={m.url} alt={m.name || ""} loading="lazy" className="w-full h-full object-cover" />
            )}
            <button type="button" aria-label="Remove"
              onClick={() => onChange((prev) => prev.filter((_, x) => x !== i))}
              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 hover:bg-red-600 text-white flex items-center justify-center">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading > 0}
          className="w-20 h-20 rounded-xl border-2 border-dashed border-gray-300 hover:border-emerald-500 hover:bg-emerald-50 text-gray-400 hover:text-emerald-700 flex flex-col items-center justify-center gap-1 text-[10px] font-bold text-center leading-tight disabled:opacity-60">
          {uploading > 0 ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImagePlus className="w-5 h-5" />}
          {uploading > 0 ? `${uploading} left` : "Photos / videos"}
        </button>
        <input ref={inputRef} type="file" multiple accept="image/*,video/*" className="hidden"
          onChange={(e) => { const files = [...e.target.files]; e.target.value = ""; if (files.length) upload(files); }} />
      </div>
      {error && <p className="text-[11px] font-bold text-red-500 mt-1.5">{error}</p>}
    </div>
  );
}

export default function CrmProjectEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [form, setForm] = useState({
    title: "",
    client_id: "",
    status: "starting-soon",
    location: "",
    start_date: "",
    expected_end_date: "",
    description: "",
  });
  const [stages, setStages] = useState([]);
  // Automatic = every stage gets an equal share of the project; Custom = admin types each share.
  const [autoShares, setAutoShares] = useState(true);
  const [ticker, setTicker] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    axios.get("/api/crm/clients").then(({ data }) => setClients(data));
  }, []);

  useEffect(() => {
    if (!isEditing) return;
    setLoading(true);
    axios
      .get(`/api/crm/projects/${id}`)
      .then(({ data }) => {
        setForm({
          title: data.title || "",
          client_id: data.client_id ?? "",
          status: data.status || "starting-soon",
          location: data.location || "",
          start_date: data.start_date?.slice(0, 10) || "",
          expected_end_date: data.expected_end_date?.slice(0, 10) || "",
          description: data.description || "",
        });
        const loaded = (data.stages || []).map((s) => ({
          id: s.id, name: s.name, weight: s.weight, progress: s.progress, note: s.note || "",
          completed_at: s.completed_at?.slice(0, 10) || "", media: s.media || [],
        }));
        // Shares that are even, or don't add up to 100 (e.g. 5% + 0%), open in automatic mode.
        const total = loaded.reduce((sum, s) => sum + (Number(s.weight) || 0), 0);
        const even = isEven(loaded) || total !== 100;
        setAutoShares(even);
        setStages(even ? evenWeights(loaded) : loaded);
        setTicker(data.ticker || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const setStage = (index, field, value) =>
    setStages((prev) => prev.map((s, i) => {
      if (i !== index) return s;
      // `value` may be an updater function (used by the photo uploader).
      const next = { ...s, [field]: typeof value === "function" ? value(s[field] || []) : value };
      // Reaching 100% dates the stage today (editable); dropping below clears it.
      if (field === "progress") {
        if (Number(value) >= 100 && !s.completed_at) next.completed_at = today();
        if (Number(value) < 100) next.completed_at = "";
      }
      return next;
    }));

  const moveStage = (index, dir) =>
    setStages((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  const splitEvenly = () => setStages((prev) => evenWeights(prev));

  // New stages: automatic mode re-splits evenly; custom mode gives the new stage whatever share is left.
  const addStage = () =>
    setStages((prev) => {
      if (autoShares) return evenWeights([...prev, { ...emptyStage }]);
      const left = 100 - prev.reduce((sum, s) => sum + (Number(s.weight) || 0), 0);
      return [...prev, { ...emptyStage, weight: Math.max(0, left) }];
    });

  const removeStage = (index) =>
    setStages((prev) => {
      const next = prev.filter((_, x) => x !== index);
      return autoShares ? evenWeights(next) : next;
    });

  const chooseMode = (auto) => {
    setAutoShares(auto);
    if (auto) splitEvenly();
  };

  const weightSum = useMemo(() => stages.reduce((sum, s) => sum + (Number(s.weight) || 0), 0), [stages]);

  const totalProgress = useMemo(() => {
    if (weightSum <= 0) return form.status === "completed" ? 100 : 0;
    const weighted = stages.reduce(
      (sum, s) => sum + (Number(s.weight) || 0) * Math.min(Number(s.progress) || 0, 100), 0
    );
    return Math.round(weighted / weightSum);
  }, [stages, weightSum, form.status]);

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        client_id: form.client_id || null,
        start_date: form.start_date || null,
        expected_end_date: form.expected_end_date || null,
        ticker: ticker.filter((t) => t.trim() !== ""),
        stages: stages
          .filter((s) => s.name.trim() !== "")
          .map((s) => ({
            id: s.id ?? null,
            name: s.name,
            weight: Number(s.weight) || 0,
            progress: Number(s.progress) || 0,
            note: s.note || null,
            completed_at: Number(s.progress) >= 100 ? s.completed_at || null : null,
            media: s.media || [],
          })),
      };
      if (isEditing) {
        await axios.put(`/api/crm/projects/${id}`, payload);
      } else {
        await axios.post("/api/crm/projects", payload);
      }
      navigate("/crm");
    } catch (e) {
      const errs = e.response?.data?.errors;
      setError(errs ? Object.values(errs).flat().join(" ") : "Could not save the project.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-gray-300" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/crm" className="w-11 h-11 rounded-2xl bg-white border border-gray-200 flex items-center justify-center text-gray-500 hover:text-[#041a12]">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-black text-[#041a12]">
              {isEditing ? "Edit Client Project" : "New Client Project"}
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">What you save here is exactly what the assigned client sees in their portal.</p>
          </div>
        </div>
        <button
          onClick={save}
          disabled={saving || !form.title.trim()}
          className="flex items-center gap-2 bg-[#041a12] hover:bg-[#0a2b1f] text-white px-6 py-3 rounded-xl text-sm font-bold disabled:opacity-40"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          {isEditing ? "Save Project" : "Create Project"}
        </button>
      </div>

      {error && <p className="text-sm font-bold text-red-500">{error}</p>}

      {/* Details */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <CardTitle icon={ClipboardList} title="Project Details" sub="Define the core information about this project." />
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-[#041a12] mb-1.5">Title *</label>
            <IconInput icon={FileText} value={form.title} onChange={set("title")}
              placeholder="e.g. 25kW Commercial Installation — Gulberg" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#041a12] mb-1.5">Assigned Client</label>
              <IconSelect icon={User} value={form.client_id} onChange={set("client_id")}>
                <option value="">— Not assigned yet —</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}{c.company ? ` (${c.company})` : ""}</option>
                ))}
              </IconSelect>
              <Hint>Only the assigned client sees this project in their portal.</Hint>
            </div>
            <div>
              <label className="block text-sm font-bold text-[#041a12] mb-1.5">Status</label>
              <IconSelect dot={statusMeta(form.status).dot} value={form.status} onChange={set("status")}>
                {CRM_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </IconSelect>
              <Hint>Shown as a label on the project in the portal.</Hint>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#041a12] mb-1.5">Location</label>
              <IconInput icon={MapPin} value={form.location} onChange={set("location")} placeholder="e.g. Lahore" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-bold text-[#041a12] mb-1.5">Start Date</label>
                <IconInput icon={Calendar} type="date" value={form.start_date} onChange={set("start_date")} />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#041a12] mb-1.5">Expected End</label>
                <IconInput icon={Calendar} type="date" value={form.expected_end_date} onChange={set("expected_end_date")} />
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-[#041a12] mb-1.5">Description</label>
            <IconInput icon={FileText} textarea rows={3} value={form.description} onChange={set("description")}
              placeholder="Scope summary the client sees — system size, panels, inverter, etc." />
          </div>
        </div>
      </div>

      {/* Stages */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <CardTitle
          icon={Layers}
          title="Stages & Progress"
          sub="Break down the project into stages and track overall progress."
          right={
            <OutlineButton onClick={addStage}>
              <Plus className="w-4 h-4" /> Add Stage
            </OutlineButton>
          }
        />

        {/* Live overall progress */}
        <div className="flex items-center gap-3 mb-4 bg-gray-50 rounded-2xl px-4 py-3.5">
          <span className="text-sm font-bold text-[#041a12] whitespace-nowrap">Overall progress</span>
          <div className="flex-1 h-2.5 bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-[#041a12] rounded-full transition-all" style={{ width: `${totalProgress}%` }} />
          </div>
          <span className="text-lg font-black text-[#041a12] w-14 text-right">{totalProgress}%</span>
        </div>

        {/* How each stage's share of the project is decided */}
        {stages.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="text-xs font-bold text-gray-500 mr-1">Stage shares:</span>
            {[[true, "Equal (automatic)"], [false, "Custom"]].map(([auto, label]) => (
              <button key={label} type="button" onClick={() => chooseMode(auto)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  autoShares === auto ? "bg-[#041a12] border-[#041a12] text-white" : "bg-white border-gray-200 text-gray-500 hover:border-gray-300"
                }`}>
                {label}
              </button>
            ))}
            <span className="text-xs text-gray-400 ml-1">
              {autoShares
                ? `Each of the ${stages.length} stages is ${stages.length ? Math.round(100 / stages.length) : 0}% of the project. Just move each stage's progress.`
                : "Type how much of the project each stage is. They should add up to 100%."}
            </span>
          </div>
        )}

        {!autoShares && stages.length > 0 && weightSum !== 100 && (
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-100 rounded-2xl px-4 py-3 mb-4">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="flex-1 min-w-[220px]">
              Shares add up to {weightSum}% ({weightSum < 100 ? `${100 - weightSum}% left to give` : `${weightSum - 100}% too much`}).
              A stage with 0% doesn't count towards overall progress.
            </span>
            <button type="button" onClick={splitEvenly}
              className="shrink-0 bg-white border border-amber-300 hover:bg-amber-100 text-amber-800 px-3 py-1.5 rounded-lg">
              Split evenly
            </button>
          </div>
        )}

        {stages.length === 0 ? (
          <InfoBanner>
            No stages yet. Click "Add Stage" for each step of the job (e.g. Survey, Panel Delivery, Installation,
            Testing &amp; Handover). The project is divided between them automatically.
          </InfoBanner>
        ) : (
          <div className="space-y-2.5">
            {stages.map((s, i) => (
              <div key={s.id ?? `new-${i}`} className="bg-gray-50 rounded-2xl p-3.5 space-y-3">
              <div className="flex flex-wrap items-end gap-2.5">
                <div className="flex flex-col gap-0.5">
                  <button type="button" onClick={() => moveStage(i, -1)} disabled={i === 0}
                    className="text-gray-300 hover:text-[#041a12] disabled:opacity-30"><ChevronUp className="w-4 h-4" /></button>
                  <button type="button" onClick={() => moveStage(i, 1)} disabled={i === stages.length - 1}
                    className="text-gray-300 hover:text-[#041a12] disabled:opacity-30"><ChevronDown className="w-4 h-4" /></button>
                </div>
                <div className="flex-1 min-w-[180px]">
                  <label className="block text-[10px] font-bold text-gray-400 mb-1">Stage {i + 1} name</label>
                  <input value={s.name} onChange={(e) => setStage(i, "name", e.target.value)}
                    className={inputCls} placeholder="e.g. Installation" />
                </div>
                <div className="w-24">
                  <label className="block text-[10px] font-bold text-gray-400 mb-1">Share of project</label>
                  {autoShares ? (
                    <div className="h-[42px] flex items-center justify-center rounded-xl bg-white border border-gray-200 text-sm font-black text-[#041a12]">
                      {s.weight}%
                    </div>
                  ) : (
                    <div className="relative">
                      <input type="number" min="0" max="100" value={s.weight}
                        onChange={(e) => setStage(i, "weight", e.target.value)}
                        className={`${inputCls} pr-7 ${!(Number(s.weight) > 0) ? "!border-amber-400 !bg-amber-50" : ""}`} />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">%</span>
                    </div>
                  )}
                </div>
                <div className="w-40">
                  <label className="block text-[10px] font-bold text-gray-400 mb-1">
                    Progress: {s.progress}%
                    {weightSum > 0 && Number(s.weight) > 0 && (
                      <span className="text-emerald-600"> · adds {Math.round((Number(s.weight) * Math.min(Number(s.progress) || 0, 100)) / weightSum)}%</span>
                    )}
                  </label>
                  <input type="range" min="0" max="100" step="5" value={s.progress}
                    onChange={(e) => setStage(i, "progress", e.target.value)}
                    className="w-full accent-[#041a12] h-2.5 mt-2.5" />
                </div>
                <div className="flex-1 min-w-[160px]">
                  <label className="block text-[10px] font-bold text-gray-400 mb-1">Note (client sees this)</label>
                  <input value={s.note} onChange={(e) => setStage(i, "note", e.target.value)}
                    className={inputCls} placeholder="Optional — e.g. panels delivered" />
                </div>
                <button type="button" onClick={() => removeStage(i)}
                  className="w-10 h-10 rounded-xl bg-red-50 hover:bg-red-100 flex items-center justify-center text-red-500 shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap items-start gap-4 sm:pl-6">
                <div className="flex-1 min-w-[220px]">
                  <label className="block text-[10px] font-bold text-gray-400 mb-1">Photos &amp; videos (client sees these)</label>
                  <StageMedia media={s.media || []} onChange={(m) => setStage(i, "media", m)} />
                </div>
                <div className="w-44">
                  <label className="block text-[10px] font-bold text-gray-400 mb-1">
                    <CalendarCheck className="inline w-3 h-3 -mt-0.5 mr-1" />Completed on
                  </label>
                  <input type="date" value={s.completed_at || ""} disabled={Number(s.progress) < 100}
                    onChange={(e) => setStage(i, "completed_at", e.target.value)}
                    className={`${inputCls} disabled:bg-gray-100 disabled:text-gray-400`} />
                  {Number(s.progress) < 100 && <Hint>Fills in when progress reaches 100%.</Hint>}
                </div>
              </div>
              </div>
            ))}
          </div>
        )}
        <Hint>
          Add a stage for each step of the job, then move its progress slider as work gets done. "adds" shows how much
          that stage is adding to the overall progress right now. Photos and videos (up to 30 MB
          each) and the completion date show on the client's portal.
        </Hint>
      </div>

      {/* Ticker */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <CardTitle
          icon={Megaphone}
          title="Ticker Messages"
          sub="Send short updates that scroll across the client portal."
          right={
            <OutlineButton onClick={() => setTicker((prev) => [...prev, ""])}>
              <Plus className="w-4 h-4" /> Add Message
            </OutlineButton>
          }
        />
        {ticker.length === 0 ? (
          <InfoBanner>
            No messages — these scroll across the project in the client portal,
            e.g. "Net metering application submitted to LESCO".
          </InfoBanner>
        ) : (
          <div className="space-y-2.5">
            {ticker.map((t, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <div className="flex-1">
                  <IconInput icon={Megaphone} value={t}
                    onChange={(e) => setTicker((prev) => prev.map((x, xi) => (xi === i ? e.target.value : x)))}
                    placeholder="Important update the client should see" />
                </div>
                <button type="button" onClick={() => setTicker((prev) => prev.filter((_, x) => x !== i))}
                  className="w-10 h-10 rounded-xl bg-red-50 hover:bg-red-100 flex items-center justify-center text-red-500 shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
        <Hint>Latest news for the client — delivery updates, approvals, payment reminders. Keep each one short.</Hint>
      </div>
    </div>
  );
}
