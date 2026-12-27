import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, BriefcaseBusiness, CalendarDays, Check, Eye, EyeOff, ExternalLink, FileImage, Globe2, Mail, Pencil, Plus, Search, Trash2, X, } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatDate } from "@safeher/i18n";
import { readSafeherDemoState, safeherDemoStateEvent, updateSafeherDemoState, } from "@safeher/utils";
import { Archive } from "lucide-react";
const blankDraft = () => ({
    title: "",
    category: "Scholarship",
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
const displayDate = (value, options) => formatDate(new Date(`${value}T12:00:00`), options);
function scholarshipStatus(scholarship, date = today(), archived = false) {
    if (archived)
        return "archived";
    return scholarship.status === "published" && scholarship.deadline < date ? "expired" : scholarship.status;
}
export function ScholarshipManagement({ showToast, searchTerm = "", portalState, onUpdatePortal, onAudit }) {
    const { t } = useTranslation("admin");
    const formRef = useRef(null);
    const [scholarships, setScholarships] = useState(() => readSafeherDemoState().scholarships);
    const [draft, setDraft] = useState(blankDraft);
    const [targetAudience, setTargetAudience] = useState("");
    const [benefits, setBenefits] = useState("");
    const [requiredDocuments, setRequiredDocuments] = useState("");
    const [editingId, setEditingId] = useState("");
    const [preview, setPreview] = useState(null);
    const [details, setDetails] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [unpublishTarget, setUnpublishTarget] = useState(null);
    const [confirmDraftSave, setConfirmDraftSave] = useState(false);
    const [query, setQuery] = useState(searchTerm);
    const [filter, setFilter] = useState("all");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [organizationFilter, setOrganizationFilter] = useState("");
    const [deadlineFilter, setDeadlineFilter] = useState("");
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
        const isArchived = Boolean(portalState?.scholarshipMeta[item.id]?.archived);
        const status = scholarshipStatus(item, today(), isArchived);
        const matchesText = `${item.title} ${item.organization} ${item.country} ${item.fieldOfStudy}`.toLowerCase().includes(query.toLowerCase());
        const matchesOrganization = item.organization.toLowerCase().includes(organizationFilter.toLowerCase());
        const matchesCategory = categoryFilter === "all" || (item.category || "Scholarship") === categoryFilter;
        const matchesDeadline = !deadlineFilter || item.deadline === deadlineFilter;
        return matchesText && matchesOrganization && matchesCategory && matchesDeadline && (filter === "all" || status === filter);
    }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [categoryFilter, deadlineFilter, filter, organizationFilter, portalState?.scholarshipMeta, query, scholarships]);
    const updateDraft = (key, value) => {
        setDraft((current) => ({ ...current, [key]: value }));
    };
    const startNew = () => {
        setDraft(blankDraft());
        setTargetAudience("");
        setBenefits("");
        setRequiredDocuments("");
        setEditingId("");
        setEditorOpen(true);
    };
    const startEdit = (scholarship) => {
        const { id, status, createdAt, updatedAt, ...fields } = scholarship;
        void status;
        void createdAt;
        void updatedAt;
        const meta = portalState?.scholarshipMeta[id];
        setDraft({ ...fields, category: scholarship.category || "Scholarship" });
        setTargetAudience(meta?.targetAudience || "");
        setBenefits(meta?.benefits || "");
        setRequiredDocuments(meta?.requiredDocuments || "");
        setEditingId(id);
        setEditorOpen(true);
    };
    const makeRecord = (status) => {
        const now = new Date().toISOString();
        const original = scholarships.find((item) => item.id === editingId);
        return {
            ...draft,
            category: draft.category || "Scholarship",
            id: original?.id || makeId(),
            status,
            createdAt: original?.createdAt || now,
            updatedAt: now,
        };
    };
    const saveRecord = (record) => {
        const previous = scholarships.find((item) => item.id === record.id);
        const next = updateSafeherDemoState((state) => ({
            ...state,
            scholarships: [
                record,
                ...state.scholarships.filter((item) => item.id !== record.id),
            ],
        }));
        setScholarships(next.scholarships);
        if (onUpdatePortal) {
            onUpdatePortal((state) => ({
                ...state,
                scholarshipMeta: {
                    ...state.scholarshipMeta,
                    [record.id]: {
                        scholarshipId: record.id,
                        targetAudience: targetAudience.trim(),
                        benefits: benefits.trim(),
                        requiredDocuments: requiredDocuments.trim(),
                        archived: state.scholarshipMeta[record.id]?.archived || false,
                    },
                },
            }));
        }
        onAudit?.({
            category: "scholarship",
            action: previous ? "Scholarship updated" : "Scholarship created",
            targetId: record.id,
            targetName: record.title,
            previousStatus: previous?.status,
            newStatus: record.status,
        });
    };
    const toggleArchive = (item) => {
        if (!onUpdatePortal)
            return;
        const currentlyArchived = Boolean(portalState?.scholarshipMeta[item.id]?.archived);
        onUpdatePortal((state) => ({
            ...state,
            scholarshipMeta: {
                ...state.scholarshipMeta,
                [item.id]: {
                    scholarshipId: item.id,
                    targetAudience: state.scholarshipMeta[item.id]?.targetAudience || "",
                    benefits: state.scholarshipMeta[item.id]?.benefits || "",
                    requiredDocuments: state.scholarshipMeta[item.id]?.requiredDocuments || "",
                    archived: !currentlyArchived,
                },
            },
        }));
        onAudit?.({
            category: "scholarship",
            action: currentlyArchived ? "Scholarship unarchived" : "Scholarship archived",
            targetId: item.id,
            targetName: item.title,
            previousStatus: currentlyArchived ? "archived" : item.status,
            newStatus: currentlyArchived ? item.status : "archived",
        });
        showToast(currentlyArchived ? t("scholarships.unarchivedToast") : t("scholarships.archivedToast"));
    };
    const commitDraft = () => {
        const original = scholarships.find((item) => item.id === editingId);
        saveRecord(makeRecord("draft"));
        setEditorOpen(false);
        setConfirmDraftSave(false);
        showToast(t("scholarships.saved"));
        if (original?.status === "published")
            setDetails(null);
    };
    const saveDraft = () => {
        if (!draft.title.trim() || !draft.organization.trim()) {
            formRef.current?.reportValidity();
            return;
        }
        const original = scholarships.find((item) => item.id === editingId);
        if (original?.status === "published") {
            setConfirmDraftSave(true);
            return;
        }
        commitDraft();
    };
    const validateForPublish = () => {
        const form = formRef.current;
        if (!form)
            return false;
        if (!form.reportValidity())
            return false;
        const requiredValues = [
            "title", "organization", "description", "eligibility", "country", "fieldOfStudy",
            "openingDate", "deadline", "officialUrl", "applicationUrl", "contactEmail",
        ];
        if (requiredValues.some((key) => !draft[key].trim()))
            return false;
        if (draft.openingDate > draft.deadline) {
            const deadlineInput = form.querySelector('[name="deadline"]');
            deadlineInput?.setCustomValidity(t("scholarships.invalidDateRange"));
            form.reportValidity();
            deadlineInput?.setCustomValidity("");
            return false;
        }
        for (const key of ["officialUrl", "applicationUrl"]) {
            try {
                const url = new URL(draft[key]);
                if (url.protocol !== "http:" && url.protocol !== "https:")
                    throw new Error("Unsupported URL protocol");
            }
            catch {
                const input = form.querySelector(`[name="${key}"]`);
                input?.setCustomValidity(t("scholarships.invalidUrl"));
                input?.reportValidity();
                input?.setCustomValidity("");
                return false;
            }
        }
        return true;
    };
    const openPreview = (event) => {
        event.preventDefault();
        if (!validateForPublish())
            return;
        setPreview(makeRecord("published"));
    };
    const publishPreview = () => {
        if (!preview)
            return;
        saveRecord(preview);
        setPreview(null);
        setEditorOpen(false);
        showToast(t("scholarships.publishedToast"));
    };
    const removeScholarship = () => {
        if (!deleteTarget)
            return;
        const next = updateSafeherDemoState((state) => ({
            ...state,
            scholarships: state.scholarships.filter((item) => item.id !== deleteTarget.id),
        }));
        setScholarships(next.scholarships);
        onAudit?.({
            category: "scholarship",
            action: "Scholarship deleted",
            targetId: deleteTarget.id,
            targetName: deleteTarget.title,
            previousStatus: deleteTarget.status,
            newStatus: "deleted",
        });
        setDeleteTarget(null);
    };
    const unpublishScholarship = () => {
        if (!unpublishTarget)
            return;
        saveRecord({ ...unpublishTarget, status: "draft", updatedAt: new Date().toISOString() });
        setUnpublishTarget(null);
        setDetails(null);
        showToast(t("scholarships.unpublishedToast"));
    };
    const uploadImage = (file) => {
        if (!file)
            return;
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
            if (typeof reader.result === "string")
                updateDraft("imageDataUrl", reader.result);
        };
        reader.onerror = () => showToast(t("scholarships.imageReadError"));
        reader.readAsDataURL(file);
    };
    const closeEditor = () => {
        setEditorOpen(false);
        setEditingId("");
        setDraft(blankDraft());
    };
    const statusLabel = (item) => t(`scholarships.${scholarshipStatus(item, today(), Boolean(portalState?.scholarshipMeta[item.id]?.archived))}`);
    return <div className="admin-module-stack">
    <header className="admin-module-intro">
      <div>
        <span className="admin-module-eyebrow">{t("common.demoData")}</span>
        <h2>{t("scholarships.title")}</h2>
        <p>{t("scholarships.subtitle")}</p>
      </div>
      <button className="button button-gold" onClick={startNew}><Plus size={16}/>{t("scholarships.add")}</button>
    </header>
    <p className="admin-demo-notice">{t("common.demo")}</p>

    <section className="panel admin-module-panel">
      <div className="admin-module-toolbar">
        <label className="admin-module-search"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("scholarships.searchAll")}/></label>
        <label className="admin-module-filter"><span>{t("scholarships.category")}</span>
          <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="all">{t("common.all")}</option>
            <option value="Scholarship">{t("categoryScholarship")}</option><option value="Fellowship">{t("categoryFellowship")}</option>
            <option value="Internship">{t("categoryInternship")}</option><option value="Employment">{t("categoryEmployment")}</option><option value="Other">{t("scholarships.other")}</option>
          </select>
        </label>
        <label className="admin-module-filter"><span>{t("scholarships.organization")}</span><input className="admin-inline-filter" value={organizationFilter} onChange={(event) => setOrganizationFilter(event.target.value)} placeholder={t("scholarships.organizationSearch")}/></label>
        <label className="admin-module-filter"><span>{t("common.status")}</span>
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">{t("common.all")}</option>
            <option value="published">{t("scholarships.published")}</option>
            <option value="draft">{t("scholarships.draft")}</option>
            <option value="expired">{t("scholarships.expired")}</option>
            <option value="archived">{t("scholarships.archived")}</option>
          </select>
        </label>
        <label className="admin-module-filter"><span>{t("scholarships.deadline")}</span><input className="admin-inline-filter admin-date-filter" type="date" value={deadlineFilter} onChange={(event) => setDeadlineFilter(event.target.value)}/></label>
        <strong className="admin-result-count">{visibleScholarships.length}</strong>
      </div>
      {visibleScholarships.length ? <div className="admin-scholarship-grid">
        {visibleScholarships.map((item) => <article className="admin-scholarship-card" key={item.id}>
          <div className="admin-scholarship-image">{item.imageDataUrl ? <img src={item.imageDataUrl} alt=""/> : <BriefcaseBusiness size={26}/>}</div>
          <div className="admin-scholarship-card-body">
            <div className="admin-scholarship-card-heading"><span className={`admin-status-badge status-${scholarshipStatus(item)}`}>{statusLabel(item)}</span><div className="admin-row-actions">
              <button className="admin-icon-action" aria-label={`${t("scholarships.details")} ${item.title}`} onClick={() => setDetails(item)}><Eye size={15}/></button>
              <button className="admin-icon-action" aria-label={`${t("common.edit")} ${item.title}`} onClick={() => startEdit(item)}><Pencil size={15}/></button>
              {item.status === "published" && <button className="admin-icon-action" aria-label={`${t("scholarships.unpublish")} ${item.title}`} onClick={() => setUnpublishTarget(item)}><EyeOff size={15}/></button>}
              {onUpdatePortal && <button className="admin-icon-action" aria-label={`${t("scholarships.archive")} ${item.title}`} onClick={() => toggleArchive(item)}><Archive size={15}/></button>}
              <button className="admin-icon-action danger" aria-label={`${t("common.delete")} ${item.title}`} onClick={() => setDeleteTarget(item)}><Trash2 size={15}/></button>
            </div></div>
            <h3>{item.title}</h3>
            <p className="admin-card-organization">{item.organization} · {item.country}</p>
            <div className="admin-scholarship-meta"><span>{t(`category${item.category || "Scholarship"}`)}</span><span><CalendarDays size={14}/>{t("scholarships.deadline")}: {item.deadline ? displayDate(item.deadline, { month: "short", day: "numeric", year: "numeric" }) : t("scholarships.noDeadline")}</span><span>{t(`scholarships.${item.studyLevel === "Undergraduate" ? "undergraduate" : item.studyLevel === "Masters" ? "masters" : "phd"}`)} · {t(`scholarships.${item.fundingType === "Full" ? "fullFunding" : "partialFunding"}`)}</span></div>
          </div>
        </article>)}
      </div> : <div className="admin-empty-state"><Search size={24}/><p>{t("common.noResults")}</p></div>}
    </section>

    {editorOpen && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget)
            closeEditor(); }}>
      <section className="admin-modal admin-scholarship-editor" role="dialog" aria-modal="true" aria-labelledby="scholarship-editor-title">
        <header className="admin-modal-header"><div><span className="admin-module-eyebrow">{t("common.demoData")}</span><h2 id="scholarship-editor-title">{editingId ? t("scholarships.edit") : t("scholarships.add")}</h2></div><button className="admin-icon-action" aria-label={t("common.close")} onClick={closeEditor}><X size={18}/></button></header>
        <form ref={formRef} onSubmit={openPreview} className="admin-scholarship-form">
          <label className="admin-field">{t("scholarships.titleField")}<input name="title" value={draft.title} onChange={(event) => updateDraft("title", event.target.value)} required/></label>
          <label className="admin-field">{t("scholarships.category")}<select value={draft.category} onChange={(event) => updateDraft("category", event.target.value)}><option value="Scholarship">{t("categoryScholarship")}</option><option value="Fellowship">{t("categoryFellowship")}</option><option value="Internship">{t("categoryInternship")}</option><option value="Employment">{t("categoryEmployment")}</option><option value="Other">{t("scholarships.other")}</option></select></label>
          <label className="admin-field">{t("scholarships.organization")}<input name="organization" value={draft.organization} onChange={(event) => updateDraft("organization", event.target.value)} required/></label>
          <label className="admin-field admin-field-wide">{t("scholarships.description")}<textarea name="description" rows={3} value={draft.description} onChange={(event) => updateDraft("description", event.target.value)} required/></label>
          <label className="admin-field admin-field-wide">{t("scholarships.eligibility")}<textarea name="eligibility" rows={3} value={draft.eligibility} onChange={(event) => updateDraft("eligibility", event.target.value)} required/></label>
          <label className="admin-field">{t("scholarships.targetAudience")}<input name="targetAudience" value={targetAudience} onChange={(event) => setTargetAudience(event.target.value)} placeholder={t("scholarships.targetAudiencePlaceholder")}/></label>
          <label className="admin-field">{t("scholarships.benefits")}<input name="benefits" value={benefits} onChange={(event) => setBenefits(event.target.value)} placeholder={t("scholarships.benefitsPlaceholder")}/></label>
          <label className="admin-field admin-field-wide">{t("scholarships.requiredDocuments")}<textarea name="requiredDocuments" rows={2} value={requiredDocuments} onChange={(event) => setRequiredDocuments(event.target.value)} placeholder={t("scholarships.requiredDocumentsPlaceholder")}/></label>
          <label className="admin-field">{t("scholarships.country")}<input name="country" value={draft.country} onChange={(event) => updateDraft("country", event.target.value)} required/></label>
          <label className="admin-field">{t("scholarships.studyLevel")}<select value={draft.studyLevel} onChange={(event) => updateDraft("studyLevel", event.target.value)}><option value="Undergraduate">{t("scholarships.undergraduate")}</option><option value="Masters">{t("scholarships.masters")}</option><option value="PhD">{t("scholarships.phd")}</option></select></label>
          <label className="admin-field">{t("scholarships.field")}<input value={draft.fieldOfStudy} onChange={(event) => updateDraft("fieldOfStudy", event.target.value)} required/></label>
          <label className="admin-field">{t("scholarships.funding")}<select value={draft.fundingType} onChange={(event) => updateDraft("fundingType", event.target.value)}><option value="Full">{t("scholarships.fullFunding")}</option><option value="Partial">{t("scholarships.partialFunding")}</option></select></label>
          <label className="admin-field">{t("scholarships.openingDate")}<input type="date" name="openingDate" value={draft.openingDate} onChange={(event) => updateDraft("openingDate", event.target.value)} required/></label>
          <label className="admin-field">{t("scholarships.deadline")}<input type="date" name="deadline" value={draft.deadline} onChange={(event) => updateDraft("deadline", event.target.value)} required/></label>
          <div className="admin-field admin-field-wide"><span>{t("scholarships.image")}</span><span className="admin-upload-control"><FileImage size={16}/><label htmlFor="scholarship-image">{t("scholarships.chooseImage")}</label><input id="scholarship-image" type="file" accept="image/*" onChange={(event) => uploadImage(event.target.files?.[0])}/></span><small>{t("scholarships.imageHelp")}</small></div>
          {draft.imageDataUrl && <div className="admin-image-preview"><img src={draft.imageDataUrl} alt={draft.title || t("scholarships.image")}/><button type="button" className="admin-text-action" onClick={() => updateDraft("imageDataUrl", "")}><X size={13}/>{t("common.delete")}</button></div>}
          <label className="admin-field">{t("scholarships.officialUrl")}<input type="url" name="officialUrl" value={draft.officialUrl} onChange={(event) => updateDraft("officialUrl", event.target.value)} placeholder="https://example.org" required/></label>
          <label className="admin-field">{t("scholarships.applicationUrl")}<input type="url" name="applicationUrl" value={draft.applicationUrl} onChange={(event) => updateDraft("applicationUrl", event.target.value)} placeholder="https://example.org/apply" required/></label>
          <label className="admin-field admin-field-wide">{t("scholarships.contactEmail")}<input type="email" value={draft.contactEmail} onChange={(event) => updateDraft("contactEmail", event.target.value)} required/></label>
          <div className="admin-form-actions">
            <button type="button" className="button button-outline" onClick={closeEditor}>{t("common.cancel")}</button>
            <button type="button" className="button button-outline" onClick={saveDraft}>{t("scholarships.saveDraft")}</button>
            <button type="submit" className="button button-gold">{t("scholarships.previewPublish")} <ArrowUpRight size={15}/></button>
          </div>
        </form>
      </section>
    </div>}

    {details && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget)
            setDetails(null); }}>
      <section className="admin-modal admin-opportunity-details" role="dialog" aria-modal="true" aria-labelledby="opportunity-details-title">
        <header className="admin-modal-header"><div><span className="admin-module-eyebrow">{t("scholarships.details")}</span><h2 id="opportunity-details-title">{details.title}</h2></div><button className="admin-icon-action" aria-label={t("common.close")} onClick={() => setDetails(null)}><X size={18}/></button></header>
        <dl className="admin-opportunity-detail-grid">
          <div><dt>{t("scholarships.organization")}</dt><dd>{details.organization}</dd></div><div><dt>{t("scholarships.category")}</dt><dd>{t(`category${details.category || "Scholarship"}`)}</dd></div>
          <div className="admin-detail-wide"><dt>{t("scholarships.description")}</dt><dd>{details.description}</dd></div><div className="admin-detail-wide"><dt>{t("scholarships.eligibility")}</dt><dd>{details.eligibility}</dd></div>
          <div><dt>{t("scholarships.country")}</dt><dd>{details.country}</dd></div><div><dt>{t("scholarships.studyLevel")}</dt><dd>{t(`scholarships.${details.studyLevel === "Undergraduate" ? "undergraduate" : details.studyLevel === "Masters" ? "masters" : "phd"}`)}</dd></div>
          <div><dt>{t("scholarships.field")}</dt><dd>{details.fieldOfStudy}</dd></div><div><dt>{t("scholarships.funding")}</dt><dd>{t(`scholarships.${details.fundingType === "Full" ? "fullFunding" : "partialFunding"}`)}</dd></div>
          <div><dt>{t("scholarships.openingDate")}</dt><dd>{details.openingDate ? displayDate(details.openingDate, { month: "long", day: "numeric", year: "numeric" }) : t("scholarships.noDeadline")}</dd></div>
          <div><dt>{t("scholarships.deadline")}</dt><dd>{details.deadline ? displayDate(details.deadline, { month: "long", day: "numeric", year: "numeric" }) : t("scholarships.noDeadline")}</dd></div>
          <div className="admin-detail-wide"><dt>{t("scholarships.officialUrl")}</dt><dd><a href={details.officialUrl} target="_blank" rel="noreferrer">{details.officialUrl} <ExternalLink size={13}/></a></dd></div>
          <div className="admin-detail-wide"><dt>{t("scholarships.applicationUrl")}</dt><dd><a href={details.applicationUrl} target="_blank" rel="noreferrer">{details.applicationUrl} <ExternalLink size={13}/></a></dd></div>
          <div><dt>{t("scholarships.contactEmail")}</dt><dd><a href={`mailto:${details.contactEmail}`}>{details.contactEmail}</a></dd></div>
          <div><dt>{t("scholarships.publicationStatus")}</dt><dd>{statusLabel(details)}</dd></div>
        </dl>
        <footer className="admin-form-actions"><button className="button button-outline" onClick={() => setDetails(null)}>{t("common.close")}</button><button className="button button-outline" onClick={() => { setDetails(null); startEdit(details); }}>{t("common.edit")}</button></footer>
      </section>
    </div>}

    {preview && <div className="admin-modal-backdrop"><section className="admin-modal admin-preview-modal" role="dialog" aria-modal="true" aria-labelledby="scholarship-preview-title">
      <header className="admin-modal-header"><div><span className="admin-module-eyebrow">{t("common.preview")}</span><h2 id="scholarship-preview-title">{preview.title}</h2></div><button className="admin-icon-action" aria-label={t("common.close")} onClick={() => setPreview(null)}><X size={18}/></button></header>
      {preview.imageDataUrl && <img className="admin-preview-image" src={preview.imageDataUrl} alt=""/>}
      <p className="admin-card-organization">{preview.organization} · {preview.country}</p>
      <p>{preview.description}</p>
      <div className="admin-preview-details"><span><b>{t("scholarships.eligibility")}</b>{preview.eligibility}</span><span><b>{t("scholarships.studyLevel")}</b>{t(`scholarships.${preview.studyLevel === "Undergraduate" ? "undergraduate" : preview.studyLevel === "Masters" ? "masters" : "phd"}`)}</span><span><b>{t("scholarships.field")}</b>{preview.fieldOfStudy}</span><span><b>{t("scholarships.deadline")}</b>{displayDate(preview.deadline, { month: "long", day: "numeric", year: "numeric" })}</span></div>
      <div className="admin-preview-links"><a href={preview.officialUrl} target="_blank" rel="noreferrer"><Globe2 size={14}/>{t("scholarships.officialUrl")} <ExternalLink size={13}/></a><a href={`mailto:${preview.contactEmail}`}><Mail size={14}/>{preview.contactEmail}</a></div>
      <footer className="admin-form-actions"><button className="button button-outline" onClick={() => setPreview(null)}>{t("common.cancel")}</button><button className="button button-gold" onClick={publishPreview}><Check size={15}/>{t("scholarships.publish")}</button></footer>
    </section></div>}

    {deleteTarget && <div className="admin-modal-backdrop"><section className="admin-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="scholarship-delete-title">
      <header className="admin-modal-header"><h2 id="scholarship-delete-title">{t("scholarships.deleteTitle")}</h2><button className="admin-icon-action" aria-label={t("common.close")} onClick={() => setDeleteTarget(null)}><X size={18}/></button></header>
      <p>{t("scholarships.deleteBody")}</p><strong>{deleteTarget.title}</strong>
      <footer className="admin-form-actions"><button className="button button-outline" onClick={() => setDeleteTarget(null)}>{t("common.cancel")}</button><button className="button button-danger" onClick={removeScholarship}><Trash2 size={15}/>{t("common.delete")}</button></footer>
    </section></div>}

    {unpublishTarget && <div className="admin-modal-backdrop"><section className="admin-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="scholarship-unpublish-title">
      <header className="admin-modal-header"><h2 id="scholarship-unpublish-title">{t("scholarships.unpublishTitle")}</h2><button className="admin-icon-action" aria-label={t("common.close")} onClick={() => setUnpublishTarget(null)}><X size={18}/></button></header>
      <p>{t("scholarships.unpublishBody")}</p><strong>{unpublishTarget.title}</strong>
      <footer className="admin-form-actions"><button className="button button-outline" onClick={() => setUnpublishTarget(null)}>{t("common.cancel")}</button><button className="button button-gold" onClick={unpublishScholarship}><EyeOff size={15}/>{t("scholarships.unpublish")}</button></footer>
    </section></div>}

    {confirmDraftSave && <div className="admin-modal-backdrop"><section className="admin-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="scholarship-draft-title">
      <header className="admin-modal-header"><h2 id="scholarship-draft-title">{t("scholarships.draftChangeTitle")}</h2><button className="admin-icon-action" aria-label={t("common.close")} onClick={() => setConfirmDraftSave(false)}><X size={18}/></button></header>
      <p>{t("scholarships.draftChangeBody")}</p>
      <footer className="admin-form-actions"><button className="button button-outline" onClick={() => setConfirmDraftSave(false)}>{t("common.cancel")}</button><button className="button button-gold" onClick={commitDraft}>{t("scholarships.saveDraft")}</button></footer>
    </section></div>}
  </div>;
}
