import { useTranslation } from "react-i18next";
export function SafeherLogo({ className = "", imageClassName = "", onClick }) {
    const { t } = useTranslation();
    return (<button className={`brand-lockup ${className}`.trim()} onClick={onClick} aria-label={t("brandHome")}>
      <img className={`brand-mark safeher-logo-image ${imageClassName}`.trim()} src="/images/safeher-mark.jpg" alt=""/>
      <span><strong>SAFEHER</strong><small>{t("logoTagline")}</small></span>
    </button>);
}
