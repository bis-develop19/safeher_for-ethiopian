import {
  ArrowRight, BriefcaseBusiness, BookOpen, ShieldCheck, Sparkles,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatNumber } from "@safeher/i18n";
import { extensions, pillars } from "@safeher/ui/data";
import { CourseProgressList, DashboardPillarCard, OpportunityStrip, SectionHeading, StatCard } from "@safeher/ui/primitives";
import type { DashboardHomeProps } from "@safeher/types";

export function UserDashboard({ name, go, openModal, toggleSaved, saved }: DashboardHomeProps) {
  const { t } = useTranslation();
  return (
    <>
      <section className="welcome-panel">
        <div className="welcome-copy">
          <span className="welcome-kicker"><Sparkles size={14} /> {t("yourNextChapter")}</span>
          <h2>{t("greeting")}, {name} <span className="wave">✦</span></h2>
          <p>{t("welcomeSub")}</p>
          <div className="welcome-actions"><button className="button button-gold" onClick={() => go("/academic")}>{t("continueLearning")} <ArrowRight size={16} /></button><button className="button button-ghost-light" onClick={() => go("/opportunities")}>{t("seeOpportunities")}</button></div>
        </div>
        <div className="welcome-art" aria-hidden="true"><div className="sun-disc" /><div className="art-ring ring-one" /><div className="art-ring ring-two" /><div className="art-spark">✦</div><div className="art-badge"><span>01</span><small>{t("yourPotential")}</small></div></div>
        <div className="welcome-slogan">{t("slogan")}</div>
      </section>
      <section className="stat-grid">
        <StatCard label={t("courses")} value={formatNumber(3)} note={t("lessonsThisWeek", { count: 2, formattedCount: formatNumber(2) })} icon={BookOpen} trend={`+${formatNumber(1)}`} />
        <StatCard label={t("opportunitiesOpen")} value={formatNumber(18)} note={t("curatedForYou")} icon={BriefcaseBusiness} trend={`+${formatNumber(4)}`} />
        <StatCard label={t("yourProgress")} value={`${formatNumber(72)}%`} note={t("greatProgress")} icon={Sparkles} trend={`+${formatNumber(12)}%`} />
      </section>
      <section className="section-block">
        <SectionHeading eyebrow={t("yourFourPillars")} title={t("explorePillars")} action={t("viewAll")} onAction={() => go("/academic")} />
        <div className="pillar-grid">{pillars.map((pillar, index) => <DashboardPillarCard key={pillar.id} pillar={pillar} index={index} go={go} />)}</div>
      </section>
      <div className="two-column-layout">
        <section className="panel learning-panel">
          <SectionHeading eyebrow={t("pickUpLearning")} title={t("continueLearning")} action={t("viewAll")} onAction={() => go("/academic")} />
          <CourseProgressList go={go} />
        </section>
        <section className="panel support-panel">
          <div className="support-shield"><ShieldCheck size={22} /></div><span className="eyebrow">{t("youAreNotAlone")}</span><h3>{t("confidential")}</h3><p>{t("safeSpace")}</p><button className="button button-outline" onClick={() => openModal("report")}>{t("reportConcern")} <ArrowRight size={15} /></button>
          <div className="support-lock"><ShieldCheck size={13} /> {t("reportDisclaimer")}</div>
        </section>
      </div>
      <section className="section-block extension-section">
        <SectionHeading eyebrow={t("moreWaysToGrow")} title={t("builtAroundAmbitions")} />
        <div className="extension-grid">{extensions.map((item) => { const Icon = item.icon; return <button key={item.id} className="extension-card" onClick={() => go(`/${item.id}`)}><span className="extension-icon"><Icon size={20} /></span><span><strong>{t(item.titleKey)}</strong><small>{t(item.descriptionKey)}</small></span><ArrowRight size={16} /></button>; })}</div>
      </section>
      <OpportunityStrip go={go} saved={saved} toggleSaved={toggleSaved} />
    </>
  );
}
