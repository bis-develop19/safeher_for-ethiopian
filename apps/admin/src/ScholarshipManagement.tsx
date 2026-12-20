import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ArrowUpRight, BriefcaseBusiness, CalendarDays, Check, ExternalLink, FileImage,
  Globe2, Mail, Pencil, Plus, Search, Trash2, X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatDate } from "@safeher/i18n";
import {
  readSafeherDemoState, safeherDemoStateEvent, updateSafeherDemoState,
  type DemoScholarship, type DemoScholarshipStatus,
} from "@safeher/utils";

type Props = { showToast: (message: string) => void; searchTerm?: string };
type ScholarshipDraft = Omit<DemoScholarship, "id" | "status" | "createdAt" | "updatedAt">;

const blankDraft = (): ScholarshipDraft => ({
  title: "",
  organization: "",
  description: "",
  eligibility: "",
  country: "",
  studyLevel: "Undergraduate",
  fieldOfStudy: "",
  fundingType: "Full",
  openingDate: "",
  deadline: "",
  imageDataUrl: "",
  officialUrl: "",
  applicationUrl: "",
  contactEmail: "",
});

const makeId = () => `scholarship-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const today = () => new Date().toISOString().slice(0, 10);
const displayDate = (value: string, options: Intl.DateTimeFormatOptions) =>
  formatDate(new Date(`${value}T12:00:00`), options);

function scholarshipStatus(scholarship: DemoScholarship, date = today()): DemoScholarshipStatus | "expired" {
  return scholarship.status === "published" && scholarship.deadline < date ? "expired" : scholarship.status;
}

export function ScholarshipManagement({ showToast, searchTerm = "" }: Props) {
  const { t } = useTranslation("admin");
  const formRef = useRef<HTMLFormElement>(null);
  const [scholarships, setScholarships] = useState(() => readSafeherDemoState().scholarships);
  const [draft, setDraft] = useState<ScholarshipDraft>(blankDraft);
  const [editingId, setEditingId] = useState("");
  const [preview, setPreview] = useState<DemoScholarship | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DemoScholarship | null>(null);
  const [query, setQuery] = useState(searchTerm);
  const [filter, setFilter] = useState("all");
  const [editorOpen, setEditorOpen] = useState(false);

  useEffect(() => {
    const sync = () => setScholarships(readSafeherDemoState().scholarships);
    window.addEventListener(safeherDemoStateEvent, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(safeherDemoStateEvent, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => setQuery(searchTerm), [searchTerm]);

  const visibleScholarships = useMemo(() => scholarships.filter((item) => {
    const status = scholarshipStatus(item);
    const matchesText = `${item.title} ${item.organization} ${item.country} ${item.fieldOfStudy}`.toLowerCase().includes(query.toLowerCase());
    return matchesText && (filter === "all" || status === filter);
  }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [filter, query, scholarships]);

  const updateDraft = (key: keyof ScholarshipDraft, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const startNew = () => {
    setDraft(blankDraft());
    setEditingId("");
    setEditorOpen(true);
  };

  const startEdit = (scholarship: DemoScholarship) => {
    const { id, status, createdAt, updatedAt, ...fields } = scholarship;
    void status;
    void createdAt;
    void updatedAt;
    setDraft(fields);
    setEditingId(id);
    setEditorOpen(true);
  };

  const makeRecord = (status: DemoScholarshipStatus): DemoScholarship => {
    const now = new Date().toISOString();
    const original = scholarships.find((item) => item.id === editingId);
    return {
      ...draft,
      id: original?.id || makeId(),
      status,
      createdAt: original?.createdAt || now,
      updatedAt: now,
    };
  };

  const saveRecord = (record: DemoScholarship) => {
    const next = updateSafeherDemoState((state) => ({
      ...state,
      scholarships: [
        record,
        ...state.scholarships.filter((item) => item.id !== record.id),
      ],
    }));
    setScholarships(next.scholarships);
  };

  const saveDraft = () => {
    if (!draft.title.trim() || !draft.organization.trim()) {
      formRef.current?.reportValidity();
      return;
    }
    const original = scholarships.find((item) => item.id === editingId);
    saveRecord(makeRecord(original?.status === "published" ? "published" : "draft"));
    setEditorOpen(false);
    showToast(t("scholarships.saved"));
  };

  const validateForPublish = (): boolean => {
    const form = formRef.current;
    if (!form) return false;
    if (!form.reportValidity()) return false;
    const requiredValues: Array<keyof ScholarshipDraft> = [
      "title", "organization", "description", "eligibility", "country", "fieldOfStudy",
      "openingDate", "deadline", "officialUrl", "applicationUrl", "contactEmail",
    ];
    if (requiredValues.some((key) => !draft[key].trim())) return false;
    if (draft.openingDate > draft.deadline) {
      const deadlineInput = form.querySelector<HTMLInputElement>('[name="deadline"]');
      deadlineInput?.setCustomValidity(t("scholarships.invalidDateRange"));
      form.reportValidity();
      deadlineInput?.setCustomValidity("");
      return false;
    }
    for (const key of ["officialUrl", "applicationUrl"] as const) {
      try {
        const url = new URL(draft[key]);
        if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Unsupported URL protocol");
      } catch {
        const input = form.querySelector<HTMLInputElement>(`[name="${key}"]`);
        input?.setCustomValidity(t("scholarships.invalidUrl"));
        input?.reportValidity();
        input?.setCustomValidity("");
        return false;
      }
    }
    return true;
  };

  const openPreview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateForPublish()) return;
    setPreview(makeRecord("published"));
  };

  const publishPreview = () => {
    if (!preview) return;
    saveRecord(preview);
    setPreview(null);
    setEditorOpen(false);
    showToast(t("scholarships.publishedToast"));
  };

  const removeScholarship = () => {
    if (!deleteTarget) return;
    const next = updateSafeherDemoState((state) => ({
      ...state,
      scholarships: state.scholarships.filter((item) => item.id !== deleteTarget.id),
    }));
    setScholarships(next.scholarships);
    setDeleteTarget(null);
  };

  const uploadImage = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast(t("scholarships.imageInvalid"));
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      showToast(t("scholarships.imageTooLarge"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") updateDraft("imageDataUrl", reader.result);
    };
    reader.onerror = () => showToast(t("scholarships.imageReadError"));
    reader.readAsDataURL(file);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setEditingId("");
    setDraft(blankDraft());
  };

  const statusLabel = (item: DemoScholarship) => t(`scholarships.${scholarshipStatus(item)}`);

  return <div className="admin-module-stack">
    <header className="admin-module-intro">
      <div>
        <span className="admin-module-eyebrow">{t("common.demoData")}</span>
        <h2>{t("scholarships.title")}</h2>
        <p>{t("scholarships.subtitle")}</p>
      </div>
      <button className="button button-gold" onClick={startNew}><Plus size={16} />{t("scholarships.add")}</button>
    </header>
    <p className="admin-demo-notice">{t("common.demo")}</p>

    <section className="panel admin-module-panel">
      <div className="admin-module-toolbar">
        <label className="admin-module-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("common.search")} /></label>
        <label className="admin-module-filter"><span>{t("common.filter")}</span>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">{t("common.all")}</option>
            <option value="published">{t("scholarships.published")}</option>
            <option value="draft">{t("scholarships.draft")}</option>
            <option value="expired">{t("scholarships.expired")}</option>
          </select>
        </label>
        <strong className="admin-result-count">{visibleScholarships.length}</strong>
      </div>
      {visibleScholarships.length ? <div className="admin-scholarship-grid">
        {visibleScholarships.map((item) => <article className="admin-scholarship-card" key={item.id}>
          <div className="admin-scholarship-image">{item.imageDataUrl ? <img src={item.imageDataUrl} alt="" /> : <BriefcaseBusiness size={26} />}</div>
          <div className="admin-scholarship-card-body">
            <div className="admin-scholarship-card-heading"><span className={`admin-status-badge status-${scholarshipStatus(item)}`}>{statusLabel(item)}</span><div className="admin-row-actions">
              <button className="admin-icon-action" aria-label={`${t("common.edit")} ${item.title}`} onClick={() => startEdit(item)}><Pencil size={15} /></button>
              <button className="admin-icon-action danger" aria-label={`${t("common.delete")} ${item.title}`} onClick={() => setDeleteTarget(item)}><Trash2 size={15} /></button>
            </div></div>
            <h3>{item.title}</h3>
            <p className="admin-card-organization">{item.organization} · {item.country}</p>
            <div className="admin-scholarship-meta"><span><CalendarDays size={14} />{t("scholarships.deadline")}: {item.deadline ? displayDate(item.deadline, { month: "short", day: "numeric", year: "numeric" }) : t("scholarships.noDeadline")}</span><span>{t(`scholarships.${item.studyLevel === "Undergraduate" ? "undergraduate" : item.studyLevel === "Masters" ? "masters" : "phd"}`)} · {t(`scholarships.${item.fundingType === "Full" ? "fullFunding" : "partialFunding"}`)}</span></div>
          </div>
        </article>)}
      </div> : <div className="admin-empty-state"><Search size={24} /><p>{t("common.noResults")}</p></div>}
    </section>

    {editorOpen && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeEditor(); }}>
      <section className="admin-modal admin-scholarship-editor" role="dialog" aria-modal="true" aria-labelledby="scholarship-editor-title">
        <header className="admin-modal-header"><div><span className="admin-module-eyebrow">{t("common.demoData")}</span><h2 id="scholarship-editor-title">{editingId ? t("scholarships.edit") : t("scholarships.add")}</h2></div><button className="admin-icon-action" aria-label={t("common.close")} onClick={closeEditor}><X size={18} /></button></header>
        <form ref={formRef} onSubmit={openPreview} className="admin-scholarship-form">
          <label className="admin-field">{t("scholarships.titleField")}<input name="title" value={draft.title} onChange={(event) => updateDraft("title", event.target.value)} required /></label>
          <label className="admin-field">{t("scholarships.organization")}<input name="organization" value={draft.organization} onChange={(event) => updateDraft("organization", event.target.value)} required /></label>
          <label className="admin-field admin-field-wide">{t("scholarships.description")}<textarea name="description" rows={3} value={draft.description} onChange={(event) => updateDraft("description", event.target.value)} required /></label>
          <label className="admin-field admin-field-wide">{t("scholarships.eligibility")}<textarea name="eligibility" rows={3} value={draft.eligibility} onChange={(event) => updateDraft("eligibility", event.target.value)} required /></label>
          <label className="admin-field">{t("scholarships.country")}<input name="country" value={draft.country} onChange={(event) => updateDraft("country", event.target.value)} required /></label>
          <label className="admin-field">{t("scholarships.studyLevel")}<select value={draft.studyLevel} onChange={(event) => updateDraft("studyLevel", event.target.value as ScholarshipDraft["studyLevel"])}><option value="Undergraduate">{t("scholarships.undergraduate")}</option><option value="Masters">{t("scholarships.masters")}</option><option value="PhD">{t("scholarships.phd")}</option></select></label>
          <label className="admin-field">{t("scholarships.field")}<input value={draft.fieldOfStudy} onChange={(event) => updateDraft("fieldOfStudy", event.target.value)} required /></label>
          <label className="admin-field">{t("scholarships.funding")}<select value={draft.fundingType} onChange={(event) => updateDraft("fundingType", event.target.value as ScholarshipDraft["fundingType"])}><option value="Full">{t("scholarships.fullFunding")}</option><option value="Partial">{t("scholarships.partialFunding")}</option></select></label>
          <label className="admin-field">{t("scholarships.openingDate")}<input type="date" name="openingDate" value={draft.openingDate} onChange={(event) => updateDraft("openingDate", event.target.value)} required /></label>
          <label className="admin-field">{t("scholarships.deadline")}<input type="date" name="deadline" value={draft.deadline} onChange={(event) => updateDraft("deadline", event.target.value)} required /></label>
          <div className="admin-field admin-field-wide"><span>{t("scholarships.image")}</span><span className="admin-upload-control"><FileImage size={16} /><label htmlFor="scholarship-image">{t("scholarships.chooseImage")}</label><input id="scholarship-image" type="file" accept="image/*" onChange={(event) => uploadImage(event.target.files?.[0])} /></span><small>{t("scholarships.imageHelp")}</small></div>
          {draft.imageDataUrl && <div className="admin-image-preview"><img src={draft.imageDataUrl} alt={draft.title || t("scholarships.image")} /><button type="button" className="admin-text-action" onClick={() => updateDraft("imageDataUrl", "")}><X size={13} />{t("common.delete")}</button></div>}
          <label className="admin-field">{t("scholarships.officialUrl")}<input type="url" name="officialUrl" value={draft.officialUrl} onChange={(event) => updateDraft("officialUrl", event.target.value)} placeholder="https://example.org" required /></label>
          <label className="admin-field">{t("scholarships.applicationUrl")}<input type="url" name="applicationUrl" value={draft.applicationUrl} onChange={(event) => updateDraft("applicationUrl", event.target.value)} placeholder="https://example.org/apply" required /></label>
          <label className="admin-field admin-field-wide">{t("scholarships.contactEmail")}<input type="email" value={draft.contactEmail} onChange={(event) => updateDraft("contactEmail", event.target.value)} required /></label>
          <div className="admin-form-actions">
            <button type="button" className="button button-outline" onClick={closeEditor}>{t("common.cancel")}</button>
            <button type="button" className="button button-outline" onClick={saveDraft}>{t("scholarships.saveDraft")}</button>
            <button type="submit" className="button button-gold">{t("scholarships.previewPublish")} <ArrowUpRight size={15} /></button>
          </div>
        </form>
      </section>
    </div>}

    {preview && <div className="admin-modal-backdrop"><section className="admin-modal admin-preview-modal" role="dialog" aria-modal="true" aria-labelledby="scholarship-preview-title">
      <header className="admin-modal-header"><div><span className="admin-module-eyebrow">{t("common.preview")}</span><h2 id="scholarship-preview-title">{preview.title}</h2></div><button className="admin-icon-action" aria-label={t("common.close")} onClick={() => setPreview(null)}><X size={18} /></button></header>
      {preview.imageDataUrl && <img className="admin-preview-image" src={preview.imageDataUrl} alt="" />}
      <p className="admin-card-organization">{preview.organization} · {preview.country}</p>
      <p>{preview.description}</p>
      <div className="admin-preview-details"><span><b>{t("scholarships.eligibility")}</b>{preview.eligibility}</span><span><b>{t("scholarships.studyLevel")}</b>{t(`scholarships.${preview.studyLevel === "Undergraduate" ? "undergraduate" : preview.studyLevel === "Masters" ? "masters" : "phd"}`)}</span><span><b>{t("scholarships.field")}</b>{preview.fieldOfStudy}</span><span><b>{t("scholarships.deadline")}</b>{displayDate(preview.deadline, { month: "long", day: "numeric", year: "numeric" })}</span></div>
      <div className="admin-preview-links"><a href={preview.officialUrl} target="_blank" rel="noreferrer"><Globe2 size={14} />{t("scholarships.officialUrl")} <ExternalLink size={13} /></a><a href={`mailto:${preview.contactEmail}`}><Mail size={14} />{preview.contactEmail}</a></div>
      <footer className="admin-form-actions"><button className="button button-outline" onClick={() => setPreview(null)}>{t("common.cancel")}</button><button className="button button-gold" onClick={publishPreview}><Check size={15} />{t("scholarships.publish")}</button></footer>
    </section></div>}

    {deleteTarget && <div className="admin-modal-backdrop"><section className="admin-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="scholarship-delete-title">
      <header className="admin-modal-header"><h2 id="scholarship-delete-title">{t("scholarships.deleteTitle")}</h2><button className="admin-icon-action" aria-label={t("common.close")} onClick={() => setDeleteTarget(null)}><X size={18} /></button></header>
      <p>{t("scholarships.deleteBody")}</p><strong>{deleteTarget.title}</strong>
      <footer className="admin-form-actions"><button className="button button-outline" onClick={() => setDeleteTarget(null)}>{t("common.cancel")}</button><button className="button button-danger" onClick={removeScholarship}><Trash2 size={15} />{t("common.delete")}</button></footer>
    </section></div>}
  </div>;
}
