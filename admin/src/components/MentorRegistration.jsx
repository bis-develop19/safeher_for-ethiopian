import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, Plus, RefreshCw, RotateCcw, ShieldCheck, UserPlus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatDate } from "@safeher/i18n";
import { SafeherApiError, apiRequest, fetchActiveUniversities } from "@safeher/utils";
import { getAdminAccessToken } from "../admin-auth";

const blankForm = {
    fullName: "",
    email: "",
    password: "",
    universityId: "",
    expertise: "",
    qualifications: "",
    experienceYears: "",
    availability: "",
    bio: "",
};

export function MentorRegistration({ session, onAudit, showToast }) {
    const { t: at } = useTranslation("admin");
    const isMainAdmin = session?.tier === "main";
    const [form, setForm] = useState(blankForm);
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState("");
    const [universities, setUniversities] = useState([]);
    const [mentors, setMentors] = useState([]);
    const [dataLoading, setDataLoading] = useState(false);
    const [dataError, setDataError] = useState("");

    const loadData = useCallback(async () => {
        if (!isMainAdmin)
            return;
        setDataLoading(true);
        setDataError("");
        try {
            const token = getAdminAccessToken();
            const [uniList, mentorData] = await Promise.all([
                fetchActiveUniversities(),
                apiRequest("/admin/mentors", { token }),
            ]);
            setUniversities(uniList);
            setMentors(Array.isArray(mentorData?.mentors) ? mentorData.mentors : []);
        }
        catch (error) {
            setDataError(error instanceof SafeherApiError ? error.message : at("auth.serverError"));
        }
        finally {
            setDataLoading(false);
        }
    }, [at, isMainAdmin]);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    if (!isMainAdmin) {
        return (
            <section className="panel admin-access-denied" role="alert">
                <h2>{at("protection.accessDenied")}</h2>
                <p>{at("mentorRegistration.mainAdminOnly")}</p>
            </section>
        );
    }

    const setField = (field, value) => {
        setForm((current) => ({ ...current, [field]: value }));
        setErrors((current) => ({ ...current, [field]: undefined }));
        setSubmitError("");
        setSuccess("");
    };

    const validate = () => {
        const nextErrors = {};
        if (!form.fullName.trim()) {
            nextErrors.fullName = at("mentorRegistration.fullNameRequired");
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
            nextErrors.email = at("auth.invalidEmail");
        }
        if (form.password.length < 12) {
            nextErrors.password = at("auth.passwordMin");
        }
        else if (new TextEncoder().encode(form.password).length > 72) {
            nextErrors.password = at("mentorRegistration.passwordTooLong");
        }
        if (form.experienceYears !== "") {
            const years = Number(form.experienceYears);
            if (!Number.isInteger(years) || years < 0 || years > 80) {
                nextErrors.experienceYears = at("mentorRegistration.experienceInvalid");
            }
        }
        return nextErrors;
    };

    const reset = () => {
        setForm(blankForm);
        setErrors({});
        setSubmitError("");
        setSuccess("");
        setShowPassword(false);
    };

    const submit = async (event) => {
        event.preventDefault();
        setSuccess("");
        setSubmitError("");
        const nextErrors = validate();
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length)
            return;

        setLoading(true);
        try {
            const token = getAdminAccessToken();
            const payload = {
                fullName: form.fullName.trim(),
                email: form.email.trim().toLowerCase(),
                password: form.password,
            };
            if (form.universityId)
                payload.universityId = form.universityId;
            if (form.expertise.trim())
                payload.expertise = form.expertise.trim();
            if (form.qualifications.trim())
                payload.qualifications = form.qualifications.trim();
            if (form.experienceYears !== "")
                payload.experienceYears = Number(form.experienceYears);
            if (form.availability.trim())
                payload.availability = form.availability.trim();
            if (form.bio.trim())
                payload.bio = form.bio.trim();

            const result = await apiRequest("/admin/mentors", {
                method: "POST",
                token,
                body: JSON.stringify(payload),
            });
            const created = result?.user;
            if (!created?.id) {
                throw new SafeherApiError(500, "INVALID_RESPONSE", at("auth.serverError"));
            }

            onAudit?.({
                category: "mentor",
                action: "Mentor account created",
                targetId: created.id,
                targetName: created.fullName,
                previousStatus: "none",
                newStatus: created.status,
                details: created.universityName || "No university assigned",
            });

            reset();
            const message = at("mentorRegistration.success", { name: created.fullName });
            setSuccess(message);
            showToast(message);
            await loadData();
        }
        catch (error) {
            if (error instanceof SafeherApiError && (error.code === "EMAIL_ALREADY_REGISTERED" || error.status === 409)) {
                setErrors({ email: at("mentorRegistration.emailDuplicate") });
            }
            else if (error instanceof SafeherApiError && error.code === "UNIVERSITY_NOT_FOUND") {
                setErrors({ universityId: at("mentorRegistration.universityInactive") });
            }
            else if (error instanceof SafeherApiError && error.code === "INVALID_PASSWORD") {
                setErrors({ password: at("mentorRegistration.passwordTooLong") });
            }
            else if (error instanceof SafeherApiError && error.status === 403) {
                setSubmitError(at("mentorRegistration.mainAdminOnly"));
            }
            else {
                setSubmitError(error instanceof SafeherApiError ? error.message : at("auth.serverError"));
            }
        }
        finally {
            setLoading(false);
        }
    };

    return (
        <div className="admin-module-stack">
            <header className="admin-module-intro">
                <div>
                    <span className="admin-module-eyebrow">{at("roles.mainAdmin")}</span>
                    <h2>{at("mentorRegistration.title")}</h2>
                    <p>{at("mentorRegistration.subtitle")}</p>
                </div>
                <div className="admin-header-button-group">
                    <button type="button" className="button button-outline" onClick={loadData} disabled={dataLoading}>
                        <RefreshCw size={14} /> {at("common.refresh")}
                    </button>
                    <span className="admin-account-count"><UserPlus size={17} />{mentors.length}</span>
                </div>
            </header>

            <p className="admin-demo-notice">
                <ShieldCheck size={15} />
                {at("mentorRegistration.scopeNoticeReal")}
            </p>

            {dataError && <p className="admin-auth-error" role="alert">{dataError}</p>}

            <section className="panel admin-module-panel">
                <form className="admin-scholarship-form" onSubmit={submit} noValidate>
                    <label className="admin-field">
                        {at("common.name")}
                        <input value={form.fullName} onChange={(event) => setField("fullName", event.target.value)} autoComplete="name" required />
                        {errors.fullName && <small className="admin-field-error">{errors.fullName}</small>}
                    </label>
                    <label className="admin-field">
                        {at("common.email")}
                        <input type="email" value={form.email} onChange={(event) => setField("email", event.target.value)} autoComplete="email" required />
                        {errors.email && <small className="admin-field-error">{errors.email}</small>}
                    </label>
                    <label className="admin-field">
                        {at("auth.passwordLabel")}
                        <span className="admin-password-wrap">
                            <input type={showPassword ? "text" : "password"} value={form.password} onChange={(event) => setField("password", event.target.value)} autoComplete="new-password" minLength={12} required />
                            <button type="button" className="admin-password-toggle" aria-label={showPassword ? at("auth.hidePassword") : at("auth.showPassword")} aria-pressed={showPassword} onClick={() => setShowPassword((current) => !current)}>
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </span>
                        {errors.password && <small className="admin-field-error">{errors.password}</small>}
                    </label>
                    <label className="admin-field">
                        {at("common.university")}
                        <select value={form.universityId} onChange={(event) => setField("universityId", event.target.value)} disabled={dataLoading}>
                            <option value="">{at("mentorRegistration.noUniversityOptional")}</option>
                            {universities.map((uni) => (
                                <option key={uni.id} value={uni.id}>{uni.name} ({uni.code})</option>
                            ))}
                        </select>
                        {errors.universityId && <small className="admin-field-error">{errors.universityId}</small>}
                    </label>
                    <label className="admin-field">
                        {at("collab.expertise")}
                        <input value={form.expertise} onChange={(event) => setField("expertise", event.target.value)} />
                    </label>
                    <label className="admin-field">
                        {at("collab.qualifications")}
                        <input value={form.qualifications} onChange={(event) => setField("qualifications", event.target.value)} />
                    </label>
                    <label className="admin-field">
                        {at("collab.experience")}
                        <input type="number" min={0} max={80} value={form.experienceYears} onChange={(event) => setField("experienceYears", event.target.value)} />
                        {errors.experienceYears && <small className="admin-field-error">{errors.experienceYears}</small>}
                    </label>
                    <label className="admin-field">
                        {at("mentorRegistration.availability")}
                        <input value={form.availability} onChange={(event) => setField("availability", event.target.value)} />
                    </label>
                    <label className="admin-field admin-field-wide">
                        {at("mentorRegistration.bio")}
                        <textarea rows={3} value={form.bio} onChange={(event) => setField("bio", event.target.value)} />
                    </label>
                    {submitError && <p className="admin-auth-error admin-field-wide" role="alert">{submitError}</p>}
                    {success && <p className="admin-auth-success admin-field-wide" role="status">{success}</p>}
                    <div className="admin-form-actions admin-field-wide">
                        <button type="button" className="button button-outline" onClick={reset} disabled={loading}>
                            <RotateCcw size={15} /> {at("common.reset")}
                        </button>
                        <button type="submit" className="button button-gold" disabled={loading}>
                            {loading ? at("mentorRegistration.creating") : <><Plus size={15} /> {at("mentorRegistration.create")}</>}
                        </button>
                    </div>
                </form>
            </section>

            <section className="panel admin-module-panel">
                <header className="admin-activity-heading">
                    <div>
                        <span className="admin-module-eyebrow">{at("roles.mainAdmin")}</span>
                        <h3>{at("mentorRegistration.registeredList")}</h3>
                    </div>
                    <strong className="admin-result-count">{mentors.length}</strong>
                </header>
                {dataLoading ? (
                    <div className="admin-empty-state"><p>{at("common.loading")}</p></div>
                ) : mentors.length ? (
                    <div className="admin-table-scroll">
                        <table className="admin-management-table">
                            <thead>
                                <tr>
                                    <th>{at("common.name")}</th>
                                    <th>{at("common.email")}</th>
                                    <th>{at("common.university")}</th>
                                    <th>{at("collab.expertise")}</th>
                                    <th>{at("accounts.registrationDate")}</th>
                                    <th>{at("common.status")}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {mentors.map((mentor) => (
                                    <tr key={mentor.id}>
                                        <td><strong>{mentor.fullName}</strong></td>
                                        <td>{mentor.email}</td>
                                        <td>{mentor.universityName || "—"}</td>
                                        <td>{mentor.expertise || "—"}</td>
                                        <td>{formatDate(mentor.createdAt, { month: "short", day: "numeric", year: "numeric" })}</td>
                                        <td><span className={`admin-status-badge status-${mentor.status}`}>{at(`accounts.${mentor.status}`)}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="admin-empty-state"><p>{at("common.noResults")}</p></div>
                )}
            </section>
        </div>
    );
}
