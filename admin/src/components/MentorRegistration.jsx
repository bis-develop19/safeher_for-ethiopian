import { useMemo, useState } from "react";
import { Eye, EyeOff, Plus, RotateCcw, ShieldCheck, UserPlus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { createDemoAccount, readSafeherDemoState, updateSafeherDemoState } from "@safeher/utils";
import { adminActorLabel, makeAdminId } from "../admin-store";

const blankForm = { fullName: "", email: "", password: "", department: "", phone: "" };

export function MentorRegistration({ portalState, accounts, session, onUpdatePortal, onAudit, showToast }) {
    const { t: at } = useTranslation("admin");
    const university = portalState.universities.find((item) => item.id === session.universityId);
    const [form, setForm] = useState(blankForm);
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState("");
    const assignedMentors = useMemo(() => accounts.filter((account) =>
        account.role === "mentor"
        && (account.universityId === session.universityId || account.institution === university?.name)
    ), [accounts, session.universityId, university?.name]);

    if (!university) {
        return (<section className="panel admin-access-denied" role="alert"><h2>{at("protection.accessDenied")}</h2><p>{at("uniDashboard.noUniversityAssigned")}</p></section>);
    }

    const setField = (field, value) => {
        setForm((current) => ({ ...current, [field]: value }));
        setErrors((current) => ({ ...current, [field]: undefined }));
        setSuccess("");
    };
    const validate = () => {
        const nextErrors = {};
        if (!form.fullName.trim()) nextErrors.fullName = at("mentorRegistration.fullNameRequired");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) nextErrors.email = at("auth.invalidEmail");
        if (form.password.length < 8) nextErrors.password = at("auth.passwordMin");
        if (!form.department.trim()) nextErrors.department = at("mentorRegistration.departmentRequired");
        if (!/^[+]?[0-9\s()-]{7,20}$/.test(form.phone.trim())) nextErrors.phone = at("mentorRegistration.phoneInvalid");
        const email = form.email.trim().toLowerCase();
        if (readSafeherDemoState().accounts.some((account) => account.email.toLowerCase() === email)) {
            nextErrors.email = at("mentorRegistration.emailDuplicate");
        }
        return nextErrors;
    };
    const reset = () => {
        setForm(blankForm);
        setErrors({});
        setSuccess("");
        setShowPassword(false);
    };
    const submit = async (event) => {
        event.preventDefault();
        setSuccess("");
        const nextErrors = validate();
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) return;

        setLoading(true);
        const now = new Date().toISOString();
        const account = {
            id: makeAdminId("mentor"),
            name: form.fullName.trim(),
            email: form.email.trim().toLowerCase(),
            institution: university.name,
            universityId: university.id,
            department: form.department.trim(),
            phone: form.phone.trim(),
            role: "mentor",
            status: "active",
            registrationDate: now.slice(0, 10),
        };

        try {
            const created = await createDemoAccount({
                id: account.id,
                name: account.name,
                email: account.email,
                password: form.password,
                institution: account.institution,
                universityId: account.universityId,
                department: account.department,
                phone: account.phone,
                role: "mentor",
                status: "active",
                registrationDate: account.registrationDate,
            });
            updateSafeherDemoState((state) => ({
                ...state,
                accountActivity: [{
                    id: makeAdminId("account-action"),
                    accountId: created.id,
                    accountName: created.name,
                    accountRole: "mentor",
                    action: "activated",
                    reason: `Created by University Admin for ${university.name}`,
                    createdAt: now,
                }, ...state.accountActivity],
            }));
            onUpdatePortal((state) => ({
                ...state,
                mentorMeta: {
                    ...state.mentorMeta,
                    [created.id]: {
                        mentorId: created.id,
                        expertise: form.department.trim(),
                        subjects: form.department.trim(),
                        qualifications: "",
                        experienceYears: 0,
                        availability: "",
                        bio: "",
                    },
                },
                notifications: [{
                    id: makeAdminId("notif"),
                    scope: "university",
                    universityId: university.id,
                    kind: "mentor-request",
                    title: at("mentorRegistration.accountCreated"),
                    body: `${created.name} — ${university.name}`,
                    createdAt: now,
                    read: false,
                }, ...state.notifications],
            }));

            onAudit?.({
                category: "mentor",
                action: "Mentor account created",
                targetId: created.id,
                targetName: created.name,
                previousStatus: "none",
                newStatus: "active",
                details: `${university.name}; temporary password was hashed`,
            });

            reset();
            setSuccess(at("mentorRegistration.success", { name: created.name }));
            showToast(at("mentorRegistration.success", { name: created.name }));
        }
        catch (error) {
            setErrors({
                email: error instanceof Error && error.message === "DUPLICATE_EMAIL"
                    ? at("mentorRegistration.emailDuplicate")
                    : at("auth.invalidCredentials"),
            });
        }
        finally {
            setLoading(false);
        }
    };

    return (
        <div className="admin-module-stack">
            <header className="admin-module-intro">
                <div><span className="admin-module-eyebrow">{university.code}</span><h2>{at("mentorRegistration.title")}</h2><p>{at("mentorRegistration.subtitle")}</p></div>
                <span className="admin-account-count"><UserPlus size={17} />{assignedMentors.length}</span>
            </header>
            <p className="admin-demo-notice"><ShieldCheck size={15} />{at("mentorRegistration.scopeNotice", { university: university.name })}</p>
            <section className="panel admin-module-panel">
                <form className="admin-scholarship-form" onSubmit={submit} noValidate>
                    <label className="admin-field">{at("common.name")}<input value={form.fullName} onChange={(event) => setField("fullName", event.target.value)} autoComplete="name" required />{errors.fullName && <small className="admin-field-error">{errors.fullName}</small>}</label>
                    <label className="admin-field">{at("common.email")}<input type="email" value={form.email} onChange={(event) => setField("email", event.target.value)} autoComplete="email" required />{errors.email && <small className="admin-field-error">{errors.email}</small>}</label>
                    <label className="admin-field">{at("auth.passwordLabel")}<span className="admin-password-wrap"><input type={showPassword ? "text" : "password"} value={form.password} onChange={(event) => setField("password", event.target.value)} autoComplete="new-password" minLength={8} required /><button type="button" className="admin-password-toggle" aria-label={showPassword ? at("auth.hidePassword") : at("auth.showPassword")} aria-pressed={showPassword} onClick={() => setShowPassword((current) => !current)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></span>{errors.password && <small className="admin-field-error">{errors.password}</small>}</label>
                    <label className="admin-field">{at("mentorRegistration.department")}<input value={form.department} onChange={(event) => setField("department", event.target.value)} required />{errors.department && <small className="admin-field-error">{errors.department}</small>}</label>
                    <label className="admin-field">{at("mentorRegistration.phone")}<input type="tel" value={form.phone} onChange={(event) => setField("phone", event.target.value)} autoComplete="tel" placeholder="+251..." required />{errors.phone && <small className="admin-field-error">{errors.phone}</small>}</label>
                    <label className="admin-field">{at("common.university")}<input value={university.name} readOnly aria-readonly="true" /></label>
                    {success && <p className="admin-auth-success admin-field-wide" role="status">{success}</p>}
                    <div className="admin-form-actions admin-field-wide">
                        <button type="button" className="button button-outline" onClick={reset} disabled={loading}><RotateCcw size={15} /> {at("common.reset")}</button>
                        <button type="button" className="button button-outline" onClick={reset} disabled={loading}>{at("common.cancel")}</button>
                        <button type="submit" className="button button-gold" disabled={loading}>{loading ? at("mentorRegistration.creating") : <><Plus size={15} /> {at("mentorRegistration.create")}</>}</button>
                    </div>
                </form>
            </section>
        </div>
    );
}
