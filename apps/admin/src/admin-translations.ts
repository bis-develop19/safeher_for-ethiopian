import type { SupportedLanguage } from "@safeher/i18n";

type TranslationRow = [string, string, string, string, string, string];

const rows: TranslationRow[] = [
  ["nav.scholarships", "Scholarship management", "የስኮላርሺፕ አስተዳደር", "ምምሕዳር ስኮላርሺፕ", "Bulchiinsa barnoota deeggaruu", "Maamulka deeqaha waxbarasho"],
  ["nav.users", "User accounts", "የተጠቃሚ መለያዎች", "ሕሳባት ተጠቀምቲ", "Herrega fayyadamtootaa", "Akoonnada isticmaaleyaasha"],
  ["nav.mentors", "Mentor accounts", "የአማካሪ መለያዎች", "ሕሳባት ኣማኸርቲ", "Herrega gorsitootaa", "Akoonnada hagayaasha"],
  ["nav.tools", "ADMIN TOOLS", "የአስተዳዳሪ መሣሪያዎች", "መሳርሒታት ኣመሓዳሪ", "MEESHAALEE BULCHAA", "QALABKA MAAMULKA"],
  ["common.demo", "Frontend demonstration only. Changes are stored in this browser and do not provide real authorization.", "የፊት ገጽ ማሳያ ብቻ ነው። ለውጦች በዚህ አሳሽ ውስጥ ይቀመጣሉ፤ እውነተኛ የመዳረሻ ፈቃድ አይሰጡም።", "ናይ ቅድሚት ማሳያ ጥራይ እዩ። ለውጢ ኣብዚ መርበብ ይዕቀብ፤ ናይ ሓቂ ፍቓድ መእተዊ ኣይህብን።", "Agarsiisa fuulduraa qofa. Jijjiiramni biraawzara kana keessatti kuufama; hayyama dhugaa hin kennu.", "Waa bandhig hore oo keliya. Isbeddellada biraawsarkan ayaa lagu kaydiyaa; ma bixiyaan oggolaansho dhab ah."],
  ["common.search", "Search by name, email or organization", "በስም፣ በኢሜይል ወይም በድርጅት ፈልግ", "ብስም፣ ኢመይል ወይ ትካል ድለ", "Maqaa, imeelii yookaan dhaabbataan barbaadi", "Ku raadi magac, iimayl ama urur"],
  ["common.filter", "Filter", "አጣራ", "ኣጣሪ", "Calali", "Shaandhee"],
  ["common.all", "All", "ሁሉም", "ኩሉ", "Hunda", "Dhammaan"],
  ["common.status", "Status", "ሁኔታ", "ኩነታት", "Haala", "Xaalad"],
  ["common.actions", "Actions", "ድርጊቶች", "ተግባራት", "Gochaalee", "Ficillo"],
  ["common.save", "Save changes", "ለውጦችን አስቀምጥ", "ለውጢ ዓቅቢ", "Jijjiirama olkaa'i", "Kaydi isbeddellada"],
  ["common.cancel", "Cancel", "ሰርዝ", "ሰርዝ", "Dhiisi", "Jooji"],
  ["common.close", "Close", "ዝጋ", "ዕጸዊ", "Cufi", "Xidh"],
  ["common.preview", "Preview", "ቅድመ እይታ", "ቅድመ ርእይ", "Dura ilaali", "Hordhac"],
  ["common.edit", "Edit", "አርትዕ", "ኣስተኻኽል", "Gulaali", "Wax ka beddel"],
  ["common.delete", "Delete", "ሰርዝ", "ኣጥፍእ", "Haqi", "Tirtir"],
  ["common.activate", "Activate", "አንቃ", "ኣንቅሕ", "Sochoosi", "Hawl geli"],
  ["common.deactivate", "Deactivate", "አቦዝን", "ኣቋርጽ", "Kuffisi", "Dami"],
  ["common.reactivate", "Reactivate", "እንደገና አንቃ", "ዳግማይ ኣንቅሕ", "Ammas sochoosi", "Dib u hawl geli"],
  ["common.suspend", "Suspend", "አግድ", "ኣግድ", "Ugguri", "Hakadee"],
  ["common.confirm", "Confirm", "አረጋግጥ", "ኣረጋግጽ", "Mirkaneessi", "Xaqiiji"],
  ["common.required", "Required", "ያስፈልጋል", "የድሊ", "Barbaachisaa", "Loo baahan yahay"],
  ["common.noResults", "No results match your search.", "ከፍለጋዎ ጋር የሚዛመድ ውጤት የለም።", "ምስ ድለትኪ ዝሰማማዕ ውጽኢት የለን።", "Bu'aan barbaacha kee wajjin walsimu hin jiru.", "Wax natiijo ah oo raadintaada ku habboon ma jirto."],
  ["common.demoData", "Demonstration data", "የማሳያ መረጃ", "ሓበሬታ ማሳያ", "Ragaa agarsiisaa", "Xogta bandhigga"],
  ["common.name", "Name", "ስም", "ስም", "Maqaa", "Magac"],
  ["common.email", "Email", "ኢሜይል", "ኢመይል", "Imeelii", "Iimayl"],
  ["common.university", "Institution", "ተቋም", "ትካል", "Dhaabbata", "Hay'ad"],
  ["scholarships.title", "Scholarship management", "የስኮላርሺፕ አስተዳደር", "ምምሕዳር ስኮላርሺፕ", "Bulchiinsa barnoota deeggaruu", "Maamulka deeqaha waxbarasho"],
  ["scholarships.subtitle", "Create, review and publish verified opportunities for SAFEHER members.", "ለSAFEHER አባላት የተረጋገጡ ዕድሎችን ይፍጠሩ፣ ይገምግሙና ያትሙ።", "ንኣባላት SAFEHER ዝተረጋገጹ ዕድላት ፍጠር፣ ገምግምን ኣሕትምን።", "Carraawwan mirkanaa'an miseensota SAFEHER'if uumi, sakatta'i, maxxansi.", "Abuur, eeg oo daabac fursado la xaqiijiyey oo loogu talagalay xubnaha SAFEHER."],
  ["scholarships.add", "Add scholarship", "ስኮላርሺፕ ጨምር", "ስኮላርሺፕ ወስኽ", "Barnoota deeggaruu dabali", "Ku dar deeq waxbarasho"],
  ["scholarships.edit", "Edit scholarship", "ስኮላርሺፕ አርትዕ", "ስኮላርሺፕ ኣስተኻኽል", "Barnoota deeggaruu gulaali", "Wax ka beddel deeqda"],
  ["scholarships.list", "Scholarship opportunities", "የስኮላርሺፕ ዕድሎች", "ዕድላት ስኮላርሺፕ", "Carraawwan deeggarsa barnootaa", "Fursadaha deeqaha waxbarasho"],
  ["scholarships.titleField", "Scholarship title", "የስኮላርሺፕ ርዕስ", "ኣርእስቲ ስኮላርሺፕ", "Mata duree deeggarsa barnootaa", "Cinwaanka deeqda"],
  ["scholarships.organization", "Organization name", "የድርጅት ስም", "ስም ትካል", "Maqaa dhaabbataa", "Magaca ururka"],
  ["scholarships.description", "Description", "መግለጫ", "መግለጺ", "Ibsa", "Sharaxaad"],
  ["scholarships.eligibility", "Eligibility requirements", "የብቁነት መስፈርቶች", "መስፈርታት ብቕዓት", "Ulaagaalee ulaagaa guutuu", "Shuruudaha u-qalmitaanka"],
  ["scholarships.country", "Country", "አገር", "ሃገር", "Biyya", "Dalka"],
  ["scholarships.studyLevel", "Study level", "የትምህርት ደረጃ", "ደረጃ ትምህርቲ", "Sadarkaa barnootaa", "Heerka waxbarashada"],
  ["scholarships.undergraduate", "Undergraduate", "የመጀመሪያ ዲግሪ", "ቀዳማይ ዲግሪ", "Digrii jalqabaa", "Shahaadada koowaad"],
  ["scholarships.masters", "Masters", "ማስተርስ", "ማስተርስ", "Digrii lammaffaa", "Shahaadada labaad"],
  ["scholarships.phd", "PhD", "ፒኤችዲ", "ፒኤችዲ", "PhD", "PhD"],
  ["scholarships.field", "Field of study", "የጥናት ዘርፍ", "ዓውዲ መጽናዕቲ", "Damee barnootaa", "Goobta waxbarashada"],
  ["scholarships.funding", "Funding type", "የገንዘብ ድጋፍ ዓይነት", "ዓይነት ደገፍ ገንዘብ", "Gosa maallaqa deeggarsaa", "Nooca maalgelinta"],
  ["scholarships.fullFunding", "Full funding", "ሙሉ ድጋፍ", "ምሉእ ደገፍ", "Deeggarsa guutuu", "Maalgelin buuxda"],
  ["scholarships.partialFunding", "Partial funding", "ከፊል ድጋፍ", "ከፊላዊ ደገፍ", "Deeggarsa muraasa", "Maalgelin qayb ah"],
  ["scholarships.openingDate", "Application opening date", "የማመልከቻ መክፈቻ ቀን", "ዕለት ምኽፋት መመልከቲ", "Guyyaa iyyannoon itti banamu", "Taariikhda furitaanka codsiga"],
  ["scholarships.deadline", "Application deadline", "የማመልከቻ የመጨረሻ ቀን", "መወዳእታ ዕለት መመልከቲ", "Guyyaa xumuraa iyyannoo", "Wakhtiga kama dambaysta codsiga"],
  ["scholarships.noDeadline", "Not set", "አልተወሰነም", "ኣይተወሰነን", "Hin murtoofne", "Lama cayimin"],
  ["scholarships.image", "Scholarship image", "የስኮላርሺፕ ምስል", "ስእሊ ስኮላርሺፕ", "Suuraa deeggarsa barnootaa", "Sawirka deeqda waxbarasho"],
  ["scholarships.chooseImage", "Choose image", "ምስል ይምረጡ", "ስእሊ ምረጽ", "Suuraa filadhu", "Dooro sawir"],
  ["scholarships.imageHelp", "Optional image, up to 1.5 MB. Stored in this browser for the demo.", "አማራጭ ምስል፣ እስከ 1.5 ሜባ። ለማሳያው በዚህ አሳሽ ይቀመጣል።", "ምስሊ ኣማራጺ፣ ክሳብ 1.5 ሜባ። ንማሳያ ኣብዚ መርበብ ይዕቀብ።", "Suuraa filannoo, hanga 1.5 MB. Agarsiisaaf biraawzara kana keessatti kuufama.", "Sawir ikhtiyaari ah, ilaa 1.5 MB. Bandhigga awgiis ayaa biraawsarkan loogu kaydiyaa."],
  ["scholarships.imageInvalid", "Choose a valid image file.", "ትክክለኛ የምስል ፋይል ይምረጡ።", "ቅኑዕ ፋይል ስእሊ ምረጽ።", "Faayilii suuraa sirrii filadhu.", "Dooro fayl sawir sax ah."],
  ["scholarships.imageTooLarge", "The image must be 1.5 MB or smaller.", "ምስሉ 1.5 ሜባ ወይም ከዚያ በታች መሆን አለበት።", "ስእሊ 1.5 ሜባ ወይ ካብኡ ንታሕቲ ክኸውን ኣለዎ።", "Suuraan 1.5 MB yookaan isaa gadi ta'uu qaba.", "Sawirku waa inuu ahaadaa 1.5 MB ama ka yar."],
  ["scholarships.imageReadError", "The selected image could not be read.", "የተመረጠውን ምስል ማንበብ አልተቻለም።", "እቲ ዝተመርጸ ስእሊ ክንበብ ኣይከኣለን።", "Suuraan filatame dubbifamuu hin dandeenye.", "Sawirka la doortay lama akhrin karin."],
  ["scholarships.officialUrl", "Official website URL", "የኦፊሴላዊ ድረ ገጽ አድራሻ", "ኣድራሻ ወግዓዊ መርበብ", "URL marsariitii ofiisaa", "URL-ka bogga rasmiga ah"],
  ["scholarships.applicationUrl", "Direct application URL", "ቀጥተኛ የማመልከቻ አድራሻ", "ቀጥታ ኣድራሻ መመልከቲ", "URL iyyannoo kallattii", "URL-ka tooska ah ee codsiga"],
  ["scholarships.contactEmail", "Contact email", "የመገናኛ ኢሜይል", "ኢመይል ርክብ", "Imeelii qunnamtii", "Iimaylka xiriirka"],
  ["scholarships.invalidUrl", "Enter a valid http or https URL.", "ትክክለኛ http ወይም https አድራሻ ያስገቡ።", "ቅኑዕ http ወይ https ኣድራሻ ኣእትዊ።", "URL http yookaan https sirrii galchi.", "Geli URL http ama https sax ah."],
  ["scholarships.invalidDateRange", "The opening date must be on or before the deadline.", "የመክፈቻ ቀኑ ከመጨረሻ ቀን በፊት ወይም እኩል መሆን አለበት።", "ዕለት ምኽፋት ቅድሚ ወይ ማዕረ መወዳእታ ዕለት ክኸውን ኣለዎ።", "Guyyaan banumsaa guyyaa xumuraa dura yookaan wajjin walqixa ta'uu qaba.", "Taariikhda furitaanku waa inay ka horraysaa ama la mid noqotaa wakhtiga kama dambaysta."],
  ["scholarships.saveDraft", "Save as draft", "እንደ ረቂቅ አስቀምጥ", "ከም ረቂቕ ዓቅቢ", "Qabannoo godhiitii olkaa'i", "U kaydi qabyo ahaan"],
  ["scholarships.previewPublish", "Preview before publishing", "ከማተም በፊት ቅድመ እይታ", "ቅድሚ ምሕታም ቅድመ ርእይ", "Maxxansuu dura ilaali", "Eeg ka hor daabacaadda"],
  ["scholarships.publish", "Publish scholarship", "ስኮላርሺፑን አትም", "ስኮላርሺፕ ኣሕትም", "Deeggarsa barnootaa maxxansi", "Daabac deeqda waxbarasho"],
  ["scholarships.published", "Published", "ታትሟል", "ተሓቲሙ", "Maxxanfameera", "La daabacay"],
  ["scholarships.draft", "Draft", "ረቂቅ", "ረቂቕ", "Qabannoo", "Qabyo"],
  ["scholarships.expired", "Expired", "ጊዜው አልፏል", "ግዜኡ ሓሊፉ", "Yeroon isaa darbeera", "Waqtigiisu dhammaaday"],
  ["scholarships.applyNow", "Apply now", "አሁን ያመልክቱ", "ሕጂ ኣመልክቲ", "Amma iyyadhu", "Hadda codso"],
  ["scholarships.details", "Details", "ዝርዝር", "ዝርዝር", "Bal'ina", "Faahfaahin"],
  ["scholarships.deleteTitle", "Delete this scholarship?", "ይህ ስኮላርሺፕ ይሰረዝ?", "ነዚ ስኮላርሺፕ ኣጥፍኦ?", "Deeggarsa barnootaa kana haquu?", "Ma tirtirtaa deeqdan?"],
  ["scholarships.deleteBody", "This removes the item from the demo list. This action cannot be undone.", "ይህ ከማሳያው ዝርዝር ያስወግደዋል። ይህን መመለስ አይቻልም።", "እዚ ካብ ዝርዝር ማሳያ የውጽኦ። እዚ ተግባር ክምለስ ኣይክእልን።", "Kun tarree agarsiisaa keessaa haqa. Gocha kana deebisuu hin danda'amu.", "Tani waxay ka saaraysaa liiska bandhigga. Dib looma celin karo."],
  ["scholarships.saved", "Scholarship saved as a draft.", "ስኮላርሺፑ እንደ ረቂቅ ተቀምጧል።", "ስኮላርሺፕ ከም ረቂቕ ተዓቂቡ።", "Deeggarsi barnootaa qabannoo ta'ee kuufameera.", "Deeqda waxaa loo kaydiyey qabyo ahaan."],
  ["scholarships.publishedToast", "Scholarship published for SAFEHER users.", "ስኮላርሺፑ ለSAFEHER ተጠቃሚዎች ታትሟል።", "ስኮላርሺፕ ንተጠቀምቲ SAFEHER ተሓቲሙ።", "Deeggarsi barnootaa fayyadamtoota SAFEHER'f maxxanfameera.", "Deeqda waxaa loo daabacay isticmaaleyaasha SAFEHER."],
  ["accounts.title", "Account management", "የመለያ አስተዳደር", "ምምሕዳር ሕሳብ", "Bulchiinsa herregaa", "Maamulka akoonnada"],
  ["accounts.usersTitle", "User accounts", "የተጠቃሚ መለያዎች", "ሕሳባት ተጠቀምቲ", "Herrega fayyadamtootaa", "Akoonnada isticmaaleyaasha"],
  ["accounts.mentorsTitle", "Mentor accounts", "የአማካሪ መለያዎች", "ሕሳባት ኣማኸርቲ", "Herrega gorsitootaa", "Akoonnada hagayaasha"],
  ["accounts.subtitle", "Review account profiles and manage demo account status without deleting records.", "የመለያ መገለጫዎችን ይመልከቱ፤ መዝገቦችን ሳይሰርዙ የማሳያ ሁኔታዎችን ያስተዳድሩ።", "መገለጺ ሕሳባት ርአ፤ መዝገባት ከይተደምሰስካ ኩነታት ማሳያ ኣመሓድር።", "Profaayila herregaa ilaali; galmee osoo hin haqin haala agarsiisaa bulchi.", "Dib u eeg astaamaha akoonnada oo maamul xaaladda bandhigga adigoon tirtirin diiwaannada."],
  ["accounts.active", "Active", "ንቁ", "ንጡፍ", "Sochii irra", "Firfircoon"],
  ["accounts.inactive", "Inactive", "የቦዘነ", "ዘይንጡፍ", "Sochii hin qabne", "Aan firfircoonayn"],
  ["accounts.pending", "Pending", "በመጠባበቅ ላይ", "ይጽበ", "Eegaa jira", "Sugaya"],
  ["accounts.suspended", "Suspended", "የታገደ", "ዝተኣገደ", "Uggurameera", "La hakiyey"],
  ["accounts.registrationDate", "Registration date", "የምዝገባ ቀን", "ዕለት ምዝገባ", "Guyyaa galmee", "Taariikhda diiwaangelinta"],
  ["accounts.profile", "Account profile", "የመለያ መገለጫ", "መገለጺ ሕሳብ", "Profaayila herregaa", "Astaanta akoonka"],
  ["accounts.reason", "Reason for deactivation", "የማቦዘን ምክንያት", "ምኽንያት ምቁራጽ", "Sababa kuffisuu", "Sababta daminta"],
  ["accounts.reasonHelp", "A reason is required and will appear in the Admin activity log.", "ምክንያት ያስፈልጋል፤ በአስተዳዳሪ እንቅስቃሴ መዝገብ ይታያል።", "ምኽንያት የድሊ፤ ኣብ መዝገብ ንጥፈት ኣመሓዳሪ ይርአ።", "Sababni barbaachisa; galmee sochii bulchaa keessatti mul'ata.", "Sabab ayaa loo baahan yahay, waxaana lagu muujin doonaa diiwaanka hawlaha maamulka."],
  ["accounts.deactivateTitle", "Deactivate account?", "መለያው ይቦዝን?", "ሕሳብ ይቋረጽ?", "Herrega kuffisuu?", "Ma damisaa akoonka?"],
  ["accounts.deactivateBody", "The account record will be kept. This demo status does not block access across devices.", "የመለያው መዝገብ ይቀመጣል። ይህ የማሳያ ሁኔታ በሌሎች መሣሪያዎች መዳረሻን አያግድም።", "መዝገብ ሕሳብ ይዕቀብ። እዚ ኩነታት ማሳያ ኣብ ካልኦት መሳርሒታት መእተዊ ኣይኣግድን።", "Galmeen herregaa ni hafa. Haalli kun meeshaalee biro irratti seenuu hin dhorku.", "Diiwaanka akoonka waa la haynayaa. Xaaladdan bandhiggu kama hor istaagayso gelitaanka qalab kale."],
  ["accounts.suspendTitle", "Suspend account?", "መለያው ይታገድ?", "ሕሳብ ይኣገድ?", "Herrega ugguruu?", "Ma hakisaa akoonka?"],
  ["accounts.reasonPlaceholder", "Enter a clear reason", "ግልጽ ምክንያት ያስገቡ", "ንጹር ምኽንያት ኣእትዊ", "Sababa ifa ta'e galchi", "Geli sabab cad"],
  ["accounts.activityLog", "Admin activity log", "የአስተዳዳሪ እንቅስቃሴ መዝገብ", "መዝገብ ንጥፈት ኣመሓዳሪ", "Galmee sochii bulchaa", "Diiwaanka hawlaha maamulka"],
  ["accounts.noActivity", "No account actions have been recorded yet.", "እስካሁን የመለያ ድርጊት አልተመዘገበም።", "ክሳብ ሕጂ ተግባር ሕሳብ ኣይተመዝገበን።", "Hanga ammaatti gochi herregaa hin galmoofne.", "Weli wax tallaabo akoon ah lama diiwaangelin."],
  ["accounts.activatedLog", "Account activated", "መለያው ነቅቷል", "ሕሳብ ነቒሑ", "Herregni socho'eera", "Akoonka waa la hawlgeliyey"],
  ["accounts.deactivatedLog", "Account deactivated", "መለያው ቦዝኗል", "ሕሳብ ተቋሪጹ", "Herregni kuffifameera", "Akoonka waa la damiyey"],
  ["accounts.suspendedLog", "Account suspended", "መለያው ታግዷል", "ሕሳብ ተኣጊዱ", "Herregni uggurameera", "Akoonka waa la hakiyey"],
  ["accounts.actionRecorded", "Account status updated and activity recorded.", "የመለያ ሁኔታ ተዘምኗል፤ እንቅስቃሴውም ተመዝግቧል።", "ኩነታት ሕሳብ ተሓዲሱ፤ ንጥፈት ተመዝጊቡ።", "Haalli herregaa haaromfameera; sochiin galmaa'eera.", "Xaaladda akoonka waa la cusboonaysiiyey, hawshiina waa la diiwaangeliyey."],
  ["accounts.demoWarning", "Status is shared only by this browser's demo apps; it is not real authorization.", "ሁኔታው በዚህ አሳሽ የማሳያ መተግበሪያዎች ብቻ ይጋራል፤ እውነተኛ የመዳረሻ ፈቃድ አይደለም።", "ኩነታት ኣብ መተግበሪታት ማሳያ ናይዚ መርበብ ጥራይ ይካፈል፤ ናይ ሓቂ ፍቓድ ኣይኮነን።", "Haalli appii agarsiisaa biraawzara kana qofa keessatti qoodama; hayyama dhugaa miti.", "Xaaladda waxaa wadaaga oo keliya barnaamijyada bandhigga ee biraawsarkan; ma aha oggolaansho dhab ah."],
  ["accounts.selectStatus", "Filter by status", "በሁኔታ አጣራ", "ብኩነታት ኣጣሪ", "Haalaan calali", "Ku shaandhee xaalad"],
  ["accounts.userRole", "User", "ተጠቃሚ", "ተጠቃሚ", "Fayyadamaa", "Isticmaale"],
  ["accounts.mentorRole", "Mentor", "አማካሪ", "ኣማኻሪ", "Gorsaa", "Hage"],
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

export const adminTranslations: Record<SupportedLanguage, Record<string, unknown>> = Object.fromEntries(
  languageOrder.map((language, index) => {
    const resource: Record<string, unknown> = {};
    for (const [key, ...values] of rows) setNestedValue(resource, key, values[index]);
    return [language, resource];
  }),
) as Record<SupportedLanguage, Record<string, unknown>>;
