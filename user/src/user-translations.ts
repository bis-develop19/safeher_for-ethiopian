import type { SupportedLanguage } from "@safeher/i18n";

type TranslationRow = [string, string, string, string, string, string];

const rows: TranslationRow[] = [
  ["accountStatus.notice", "Your demo account is {{status}}. This browser-only status is for demonstration and does not enforce access.", "የማሳያ መለያዎ {{status}} ነው። ይህ በዚህ አሳሽ ብቻ የሚታይ ሁኔታ ለማሳያ ነው፤ መዳረሻን አያግድም።", "ሕሳብ ማሳያኺ {{status}} እዩ። እዚ ኣብዚ መርበብ ጥራይ ዝርአ ኩነታት ንማሳያ እዩ፤ መእተዊ ኣይኣግድን።", "Herregni agarsiisaa kee {{status}} dha. Haalli kun biraawzara kana qofa keessatti mul'ata; agarsiisaaf qofa malee seenuu hin dhorku.", "Akoonkaaga bandhigga waa {{status}}. Xaaladdan biraawsarkan oo keliya ayaa loogu talagalay bandhig, mana xannibayso gelitaanka."],
  ["accountStatus.active", "active", "ንቁ", "ንጡፍ", "sochii irra", "firfircoon"],
  ["accountStatus.inactive", "inactive", "የቦዘነ", "ዘይንጡፍ", "sochii hin qabne", "aan firfircoonayn"],
  ["accountStatus.pending", "pending", "በመጠባበቅ ላይ", "ይጽበ", "eegaa jira", "sugaya"],
  ["accountStatus.suspended", "suspended", "የታገደ", "ዝተኣገደ", "uggurameera", "la hakiyey"],
  ["scholarship.details", "Scholarship details", "የስኮላርሺፕ ዝርዝር", "ዝርዝር ስኮላርሺፕ", "Bal'ina deeggarsa barnootaa", "Faahfaahinta deeqda waxbarasho"],
  ["scholarship.description", "Description", "መግለጫ", "መግለጺ", "Ibsa", "Sharaxaad"],
  ["scholarship.eligibility", "Eligibility", "ብቁነት", "ብቕዓት", "Ulaagaa guutuu", "U-qalmitaanka"],
  ["scholarship.studyLevel", "Study level", "የትምህርት ደረጃ", "ደረጃ ትምህርቲ", "Sadarkaa barnootaa", "Heerka waxbarashada"],
  ["scholarship.undergraduate", "Undergraduate", "የመጀመሪያ ዲግሪ", "ቀዳማይ ዲግሪ", "Digrii jalqabaa", "Shahaadada koowaad"],
  ["scholarship.masters", "Masters", "ማስተርስ", "ማስተርስ", "Digrii lammaffaa", "Shahaadada labaad"],
  ["scholarship.phd", "PhD", "ፒኤችዲ", "ፒኤችዲ", "PhD", "PhD"],
  ["scholarship.field", "Field of study", "የጥናት ዘርፍ", "ዓውዲ መጽናዕቲ", "Damee barnootaa", "Goobta waxbarashada"],
  ["scholarship.funding", "Funding", "የገንዘብ ድጋፍ", "ደገፍ ገንዘብ", "Maallaqa deeggarsaa", "Maalgelin"],
  ["scholarship.opening", "Opens", "የሚከፈትበት ቀን", "ዝኽፈተሉ ዕለት", "Guyyaa itti banamu", "Wuxuu furmayaa"],
  ["scholarship.officialWebsite", "Official website", "ኦፊሴላዊ ድረ ገጽ", "ወግዓዊ መርበብ", "Marsariitii ofiisaa", "Bogga rasmiga ah"],
  ["scholarship.full", "Full funding", "ሙሉ ድጋፍ", "ምሉእ ደገፍ", "Deeggarsa guutuu", "Maalgelin buuxda"],
  ["scholarship.partial", "Partial funding", "ከፊል ድጋፍ", "ከፊላዊ ደገፍ", "Deeggarsa muraasa", "Maalgelin qayb ah"],
];

const languageOrder: SupportedLanguage[] = ["en", "am", "ti", "om", "so"];

function setNestedValue(target: Record<string, unknown>, path: string, value: string) {
  const parts = path.split(".");
  let current = target;
  for (const part of parts.slice(0, -1)) {
    const child = current[part];
    if (typeof child !== "object" || child === null) current[part] = {};
    current = current[part] as Record<string, unknown>;
  }
  current[parts[parts.length - 1]] = value;
}

export const userTranslations: Record<SupportedLanguage, Record<string, unknown>> = Object.fromEntries(
  languageOrder.map((language, index) => {
    const resource: Record<string, unknown> = {};
    for (const [key, ...values] of rows) setNestedValue(resource, key, values[index]);
    return [language, resource];
  }),
) as Record<SupportedLanguage, Record<string, unknown>>;
