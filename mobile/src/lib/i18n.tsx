import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Lang = 'en' | 'mr' | 'hi';
export const LANGS: { code: Lang; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'mr', label: 'मराठी' },
  { code: 'hi', label: 'हिन्दी' },
];

const en = {
  home: 'Home', jobs: 'Jobs', locum: 'Locum', market: 'Market', account: 'Account',
  tagline: 'Healthcare careers, simplified',
  heroTitle: 'Find your next role in healthcare & hospitals',
  heroSub: 'Doctors, nurses, technicians and administrators — discover verified hospital vacancies and apply in minutes.',
  searchPlaceholder: 'Job title, hospital or keyword', search: 'Search',
  liveVacancies: 'Live vacancies', verifiedHospitals: 'Verified hospitals', specializations: 'Specializations',
  latestVacancies: 'Latest vacancies', latestSub: 'Freshly posted by verified hospitals.', viewAll: 'View all',
  liveNote: 'Open roles across all hospitals', hospNote: 'Checked by the HospioJob team', specNote: 'Departments hiring now',
  bySpec: 'Specialization-wise vacancies', colSpec: 'Specialization', colJobs: 'Jobs',
  locumTitle: 'Locum & shift marketplace', locumSub: 'Find temporary shifts at hospitals near you, or fill a vacant shift in hours.',
  marketTitle: 'Healthcare marketplace', marketSub: 'Hospital licensing, equipment, ICU/OT setup, NABH consultants and clinics on rent or lease.',
  howItWorks: 'How it works',
  step1: 'Create your profile', step1Sub: 'Register, complete your profile and upload your resume.',
  step2: 'Search and apply', step2Sub: 'Filter by specialization, city, experience and salary, then apply.',
  step3: 'Track your progress', step3Sub: 'See when hospitals review, shortlist or reject your application.',
  forSeekers: 'For job seekers', forSeekersSub: 'Build a profile, upload your resume, save jobs and track every application.',
  forHospitals: 'For hospitals', forHospitalsSub: 'Post vacancies, review applicants and shortlist the right professionals.',
  joinSeeker: 'Join as job seeker', registerHospital: 'Register your hospital',
  findJobs: 'Find Jobs', findJobsSub: 'Search verified vacancies from hospitals across Maharashtra.',
  filters: 'Filters', clearFilters: 'Clear filters', apply: 'Apply', jobsFound: 'jobs found', shiftsFound: 'shifts found', listingsFound: 'listings found',
  noResults: 'Nothing matches your search', noResultsSub: 'Try changing or clearing some filters.',
  login: 'Log in', logout: 'Log out', createAccount: 'Create account', loginToApply: 'Log in to apply',
  applyNow: 'Apply now', applied: 'Applied', save: 'Save', saved: 'Saved',
  jobDescription: 'Job description', requirements: 'Requirements', benefits: 'Benefits', aboutHospital: 'About the hospital',
  location: 'Location', experience: 'Experience', salary: 'Salary', openings: 'Openings', applyBy: 'Apply by', posted: 'Posted',
  verified: 'Verified', language: 'Language',
  myApplications: 'My applications', savedJobs: 'Saved jobs', myShifts: 'My locum shifts', editProfile: 'Edit profile',
  requestShift: 'Request this shift', enquire: 'Send enquiry',
};
type Dict = typeof en;
export type TKey = keyof Dict;

const mr: Partial<Dict> = {
  home: 'मुख्यपृष्ठ', jobs: 'नोकऱ्या', locum: 'लोकम', market: 'बाजार', account: 'खाते',
  tagline: 'आरोग्य क्षेत्रातील करिअर, सोपे',
  heroTitle: 'आरोग्यसेवा आणि रुग्णालयांमध्ये तुमची पुढची नोकरी शोधा',
  heroSub: 'डॉक्टर, परिचारिका, तंत्रज्ञ आणि प्रशासक — सत्यापित रुग्णालयांच्या जागा शोधा आणि काही मिनिटांत अर्ज करा.',
  searchPlaceholder: 'पद, रुग्णालय किंवा शब्द', search: 'शोधा',
  liveVacancies: 'सध्याच्या जागा', verifiedHospitals: 'सत्यापित रुग्णालये', specializations: 'विशेषता',
  latestVacancies: 'नवीन जागा', latestSub: 'सत्यापित रुग्णालयांनी नुकत्याच दिलेल्या जागा.', viewAll: 'सर्व पहा',
  liveNote: 'सर्व रुग्णालयांतील खुल्या जागा', hospNote: 'HospioJob टीमने तपासलेली', specNote: 'सध्या भरती करणारे विभाग',
  bySpec: 'विशेषतेनुसार जागा', colSpec: 'विशेषता', colJobs: 'जागा',
  locumTitle: 'लोकम आणि शिफ्ट बाजार', locumSub: 'जवळच्या रुग्णालयांत तात्पुरत्या शिफ्ट शोधा.',
  marketTitle: 'आरोग्यसेवा बाजार', marketSub: 'परवाने, उपकरणे, ICU/OT सेटअप, NABH सल्लागार आणि भाड्याने दवाखाने.',
  howItWorks: 'हे कसे काम करते',
  step1: 'तुमचे प्रोफाइल तयार करा', step1Sub: 'नोंदणी करा, प्रोफाइल पूर्ण करा आणि बायोडाटा अपलोड करा.',
  step2: 'शोधा आणि अर्ज करा', step2Sub: 'विशेषता, शहर, अनुभव आणि पगारानुसार शोधा.',
  step3: 'प्रगती पहा', step3Sub: 'रुग्णालयाने अर्ज पाहिला, निवडला की नाकारला ते पहा.',
  forSeekers: 'नोकरी शोधणाऱ्यांसाठी', forHospitals: 'रुग्णालयांसाठी',
  joinSeeker: 'नोकरी शोधणारा म्हणून सामील व्हा', registerHospital: 'तुमच्या रुग्णालयाची नोंदणी करा',
  findJobs: 'नोकऱ्या शोधा', filters: 'फिल्टर', clearFilters: 'फिल्टर काढा', apply: 'लागू करा',
  login: 'लॉग इन', logout: 'लॉग आउट', createAccount: 'खाते तयार करा', loginToApply: 'अर्जासाठी लॉग इन करा',
  applyNow: 'आता अर्ज करा', applied: 'अर्ज केला', save: 'जतन करा', saved: 'जतन केले',
  jobDescription: 'कामाचे वर्णन', requirements: 'आवश्यकता', benefits: 'फायदे', aboutHospital: 'रुग्णालयाबद्दल',
  location: 'ठिकाण', experience: 'अनुभव', salary: 'पगार', openings: 'जागा', applyBy: 'अंतिम तारीख', posted: 'प्रकाशित',
  verified: 'सत्यापित', language: 'भाषा', myApplications: 'माझे अर्ज', savedJobs: 'जतन केलेल्या नोकऱ्या',
  myShifts: 'माझ्या शिफ्ट', editProfile: 'प्रोफाइल संपादित करा', requestShift: 'ही शिफ्ट मागा', enquire: 'चौकशी पाठवा',
  noResults: 'काहीही सापडले नाही', noResultsSub: 'फिल्टर बदलून पहा.',
};

const hi: Partial<Dict> = {
  home: 'होम', jobs: 'नौकरियाँ', locum: 'लोकम', market: 'बाज़ार', account: 'खाता',
  tagline: 'स्वास्थ्य करियर, आसान',
  heroTitle: 'स्वास्थ्य सेवा और अस्पतालों में अपनी अगली नौकरी खोजें',
  heroSub: 'डॉक्टर, नर्स, तकनीशियन और प्रशासक — सत्यापित अस्पतालों की रिक्तियाँ खोजें और मिनटों में आवेदन करें।',
  searchPlaceholder: 'पद, अस्पताल या कीवर्ड', search: 'खोजें',
  liveVacancies: 'मौजूदा रिक्तियाँ', verifiedHospitals: 'सत्यापित अस्पताल', specializations: 'विशेषज्ञताएँ',
  latestVacancies: 'नई रिक्तियाँ', latestSub: 'सत्यापित अस्पतालों द्वारा हाल ही में पोस्ट की गईं।', viewAll: 'सभी देखें',
  liveNote: 'सभी अस्पतालों में खुली रिक्तियाँ', hospNote: 'HospioJob टीम द्वारा जाँचे गए', specNote: 'अभी भर्ती कर रहे विभाग',
  bySpec: 'विशेषज्ञता के अनुसार रिक्तियाँ', colSpec: 'विशेषज्ञता', colJobs: 'नौकरियाँ',
  locumTitle: 'लोकम और शिफ्ट बाज़ार', locumSub: 'पास के अस्पतालों में अस्थायी शिफ्ट खोजें।',
  marketTitle: 'स्वास्थ्य सेवा बाज़ार', marketSub: 'लाइसेंस, उपकरण, ICU/OT सेटअप, NABH सलाहकार और किराये पर क्लिनिक।',
  howItWorks: 'यह कैसे काम करता है',
  step1: 'अपनी प्रोफ़ाइल बनाएँ', step1Sub: 'रजिस्टर करें, प्रोफ़ाइल पूरी करें और रिज़्यूमे अपलोड करें।',
  step2: 'खोजें और आवेदन करें', step2Sub: 'विशेषज्ञता, शहर, अनुभव और वेतन से फ़िल्टर करें।',
  step3: 'प्रगति देखें', step3Sub: 'देखें कब अस्पताल ने आवेदन देखा, चुना या अस्वीकार किया।',
  forSeekers: 'नौकरी खोजने वालों के लिए', forHospitals: 'अस्पतालों के लिए',
  joinSeeker: 'नौकरी खोजने वाले के रूप में जुड़ें', registerHospital: 'अपना अस्पताल रजिस्टर करें',
  findJobs: 'नौकरियाँ खोजें', filters: 'फ़िल्टर', clearFilters: 'फ़िल्टर हटाएँ', apply: 'लागू करें',
  login: 'लॉग इन', logout: 'लॉग आउट', createAccount: 'खाता बनाएँ', loginToApply: 'आवेदन के लिए लॉग इन करें',
  applyNow: 'अभी आवेदन करें', applied: 'आवेदन किया', save: 'सहेजें', saved: 'सहेजा गया',
  jobDescription: 'नौकरी का विवरण', requirements: 'आवश्यकताएँ', benefits: 'लाभ', aboutHospital: 'अस्पताल के बारे में',
  location: 'स्थान', experience: 'अनुभव', salary: 'वेतन', openings: 'पद', applyBy: 'अंतिम तिथि', posted: 'पोस्ट किया',
  verified: 'सत्यापित', language: 'भाषा', myApplications: 'मेरे आवेदन', savedJobs: 'सहेजी गई नौकरियाँ',
  myShifts: 'मेरी शिफ्ट', editProfile: 'प्रोफ़ाइल संपादित करें', requestShift: 'यह शिफ्ट माँगें', enquire: 'पूछताछ भेजें',
  noResults: 'कुछ नहीं मिला', noResultsSub: 'फ़िल्टर बदलकर देखें।',
};

const dicts: Record<Lang, Partial<Dict>> = { en, mr, hi };

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: TKey) => string }>({
  lang: 'en', setLang: () => {}, t: (k) => en[k],
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');
  useEffect(() => {
    AsyncStorage.getItem('hj.lang').then((l) => { if (l === 'mr' || l === 'hi' || l === 'en') setLangState(l); });
  }, []);
  const setLang = (l: Lang) => { setLangState(l); AsyncStorage.setItem('hj.lang', l); };
  const t = (k: TKey) => dicts[lang][k] ?? en[k];
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
