import { BookOpen, BriefcaseBusiness, Lightbulb, ShieldCheck, GraduationCap, Network, Compass } from "lucide-react";
export const pillars = [
    {
        id: "academic",
        titleKey: "academic",
        descriptionKey: "pillarAcademicDescription",
        icon: BookOpen,
        color: "lilac",
        metricKey: "metricLearningPaths",
        detailKey: "pillarAcademicDetail",
    },
    {
        id: "protect",
        titleKey: "protect",
        descriptionKey: "pillarProtectDescription",
        icon: ShieldCheck,
        color: "rose",
        metricKey: "metricSupport",
        detailKey: "pillarProtectDetail",
    },
    {
        id: "opportunities",
        titleKey: "opportunities",
        descriptionKey: "pillarOpportunitiesDescription",
        icon: BriefcaseBusiness,
        color: "mint",
        metricKey: "metricOpenOpportunities",
        detailKey: "pillarOpportunitiesDetail",
    },
    {
        id: "innovation",
        titleKey: "innovation",
        descriptionKey: "pillarInnovationDescription",
        icon: Lightbulb,
        color: "amber",
        metricKey: "metricFounderStories",
        detailKey: "pillarInnovationDetail",
    },
];
export const extensions = [
    { id: "academy", titleKey: "academy", descriptionKey: "academyDescription", icon: GraduationCap },
    { id: "career", titleKey: "career", descriptionKey: "careerDescription", icon: Compass },
    { id: "institutions", titleKey: "institutions", descriptionKey: "institutionsDescription", icon: Network },
];
export const courses = [
    { titleKey: "courseSpeaking", nextLessonKey: "lessonSpeaking", categoryKey: "categoryLeadership", categoryId: "leadership", descriptionKey: "courseDescriptionPublicSpeaking", progress: 68, mentor: "Dr. Hana Bekele", color: "gold" },
    { titleKey: "courseDataScience", nextLessonKey: "lessonDataScience", categoryKey: "categoryTechnology", categoryId: "technology", descriptionKey: "courseDescriptionDataScience", progress: 34, mentor: "Mekdes Abebe", color: "blue" },
    { titleKey: "courseResearchWriting", nextLessonKey: "lessonResearchWriting", categoryKey: "categoryAcademic", categoryId: "academic", descriptionKey: "courseDescriptionResearch", progress: 82, mentor: "Sara Tadesse", color: "plum" },
];
export const opportunities = [
    { titleKey: "opportunityWomenStem", organization: "Ethiopian Higher Education Network", typeId: "scholarship", typeKey: "categoryScholarship", deadline: "2027-02-05", locationKey: "locationAddisHybrid" },
    { titleKey: "opportunitySocialImpact", organization: "The Growth Collective", typeId: "fellowship", typeKey: "categoryFellowship", deadline: "2027-03-12", locationKey: "locationRegionalRemote" },
    { titleKey: "opportunityProductDesign", organization: "Liyu Digital", typeId: "internship", typeKey: "categoryInternship", deadline: "2027-01-21", locationKey: "locationAddisAbaba" },
    { titleKey: "opportunityResearchAssociate", organization: "Women Forward Ethiopia", typeId: "employment", typeKey: "categoryEmployment", deadline: "2027-02-02", locationKey: "locationDireDawaHybrid" },
];
export const mentorStudents = [
    { name: "Selamawit T.", focusKey: "focusComputerScienceYear3", progress: 82, nextAt: "2026-12-21T14:30:00+03:00", initials: "ST", tone: "gold" },
    { name: "Hana M.", focusKey: "focusPublicHealthYear2", progress: 64, nextAt: "2026-12-22T10:00:00+03:00", initials: "HM", tone: "rose" },
    { name: "Rahel G.", focusKey: "focusBusinessYear4", progress: 91, nextAt: "2026-12-24T11:30:00+03:00", initials: "RG", tone: "blue" },
];
export const barValues = [40, 58, 48, 71, 62, 84, 76, 94, 72, 89, 80, 100];
