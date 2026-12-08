import type { Metadata } from 'next';
import { SITE } from '@ddots/shared';
import { GuideView, type Guide } from '@/components/seo/guide-view';

/**
 * Every fact below comes from the licensing authorities' own published documents (DHA, DOH, MoHAP), read in full
 * in Dec 2026. Where an authority does not publish a figure (e.g. DOH fees, DOH licence validity), the page says so
 * and links to the official source instead of guessing.
 */
const g: Guide = {
  path: '/resources/medical-licence-uae',
  label: 'Medical Licences (DHA, DOH, MOHAP)',
  h1: 'Medical Licences in the UAE: DHA, DOH (HAAD) & MOHAP Explained',
  intro:
    'Doctors, nurses, pharmacists and other health professionals must be licensed by the health authority of the emirate where they work: the Dubai Health Authority (DHA) in Dubai, the Department of Health (DOH, formerly HAAD) in Abu Dhabi, and the Ministry of Health and Prevention (MOHAP) in the other emirates. This guide summarises what each authority itself publishes.',
  updated: '2026-12-08',
  steps: [
    { name: 'Pick the right authority', text: 'Your licence depends on where you will work: DHA for Dubai, DOH for Abu Dhabi, MOHAP for the Northern Emirates and federal facilities.' },
    { name: 'Verify your documents', text: 'Your education, experience and licences are checked at source (Primary Source Verification), done through Dataflow for DHA and DOH.' },
    { name: 'Pass the assessment', text: 'DHA and DOH require a licensing assessment unless you are exempt. DHA uses a computer-based test with Prometric and/or an oral assessment.' },
    { name: 'Get registered, then licensed by an employer', text: 'In Dubai the registration is not a permit to practise: a licensed health facility must activate it into a licence. In the Northern Emirates MOHAP licenses professionals through applications made by their facility.' },
    { name: 'Renew on time and keep your CPD up', text: 'Practising on an expired licence is not permitted. Renewal requires your continuing professional development (CPD/CME) points.' },
  ],
  sections: [
    {
      h: 'Which authority licenses you?',
      p: [
        'DHA: its licensing manual states that all health professionals must be licensed to provide healthcare in the emirate of Dubai, and its FAQ says the DHA’s jurisdiction is “All Dubai”. Applications go through Sheryan, DHA’s online licensing system. Manual or emailed applications are not accepted.',
        'DOH: the Department of Health is, in its own words, “previously known as the Health Authority - Abu Dhabi (HAAD)”, the regulator of the Abu Dhabi health system. So a “HAAD licence” and a “DOH licence” are the same thing: an Abu Dhabi licence, applied for through the TAMM portal.',
        'MOHAP: the federal ministry licenses health professionals through facility applications. Its licensing page lists MOHAP offices in Sharjah, Ajman, Fujairah, Ras Al Khaimah and Umm Al Quwain.',
        'Dubai Healthcare City, free-zone and other special regimes have their own rules and are not covered here. Check with the relevant authority.',
      ],
    },
    {
      h: 'Dubai (DHA): how it works',
      p: [
        'DHA’s manual sets out the route: create a Sheryan account and take the self-assessment, meet the professional qualification requirements (PQR), obtain a positive Primary Source Verification result, pass the DHA assessment, and receive the Professional Registration Certificate. A hiring facility with a valid DHA facility licence then activates the registration.',
        'The registration certificate is valid for one year from the result date and is not a permit to practise. You may not practise until a facility activates it into a licence. Your first DHA licence is always full-time.',
        'Documents and checks: original qualifications (with a certified translation if not in English or Arabic), a Good Standing Certificate not older than 6 months, a valid passport and recent photograph, professional liability insurance, and current life-support certification as the manual requires. DHA may ask for a UAE Ministry of Education equivalency certificate for some qualifications.',
        'Primary Source Verification is done by Dataflow. DHA’s FAQ says a new report takes 15 working days from payment, and an existing report transferred from another authority takes 5 working days, with a transfer fee of AED 300.',
      ],
    },
    {
      h: 'Dubai (DHA): assessment, validity and CPD',
      p: [
        'DHA assessment is either or both of a computer-based test (CBT, run with Prometric) and an oral assessment, depending on your category. A candidate gets three attempts; failing the third blocks reapplication for two years. CBT results appear in Sheryan within 2 working days and oral results within 3 to 5 working days. Some applicants are exempt, for example those who passed a DHA assessment for the same title within five years without a gap in practice.',
        'A DHA licence can be issued and renewed for one, two or three years. An expired DHA licence can be renewed within six months of expiry, with a late penalty, and clinical practice is not permitted while it is expired.',
        'CPD points required each year: physicians and dentists 40, nurses 20, allied healthcare and TCAM 10, pharmacists 20. For two- or three-year licences the target is doubled or tripled, and at least 70% of the points must be in your own specialty. A licence cannot be renewed if the required CPD is not achieved, and up to 100% of the points may be earned online.',
        'Part-time licences: a general practitioner, general dentist, nurse, midwife, allied health professional or TCAM practitioner may hold 1 part-time permission; non-surgical specialists 2; surgical specialists and consultants 4. Converting a part-time to a full-time licence costs AED 200 according to DHA’s FAQ.',
      ],
      links: [
        { href: 'https://www.dha.gov.ae/uploads/052025/Manual%20For%20Licensing%20Healthcare%20Professionals-Final202555984.pdf', label: 'DHA Manual for Licensing Healthcare Professionals (v1.2, 2025) — official PDF' },
        { href: 'https://www.dha.gov.ae/uploads/052025/Manual%20for%20DHA%20Professional%20Assessment-Final2025513536.pdf', label: 'DHA Manual for Professional Assessment (Oral/CBT) — official PDF' },
        { href: 'https://services.dha.gov.ae/sheryan/wps/portal/home/faq', label: 'Sheryan FAQ — Dubai Health Authority' },
      ],
    },
    {
      h: 'Abu Dhabi (DOH, formerly HAAD): how it works',
      p: [
        'According to DOH’s FAQ, you register on TAMM with your ID number or UAE PASS, choose the DOH services and apply for the issuance of a medical professional licence. You then upload your documents for verification by the Dataflow company. After verification, the file goes to the health licensing department, and if it is approved you move on to the examination stage. Results and exam booking and payment are handled in TAMM under “Licenses for Health Professionals”.',
        'DOH’s Healthcare Professionals Manual says a licensed professional must meet the PQR standards of education, qualification, training and experience, give consent for Primary Source Verification, and pass a DOH-approved exam unless DOH exempts them. The licence states the profession, any speciality and any seniority level.',
        'Renewal: a licence must be renewed no later than its expiry date or it is automatically suspended, and late renewal may attract fines. Applications for renewal must be made at least 90 days before the renewal date and can be made up to 6 months in advance. Each licensee must earn the CPD quota set by DOH, and submit the CME hours on renewal.',
        'If a licence has been revoked or has expired, DOH’s FAQ says to re-register through the Dataflow website, attaching the previous Dataflow data and your UIN.',
        'DOH does not publish licence fees, validity length or CPD hour totals in the documents this guide draws on, so they are not stated here. Check the TAMM service page for current figures.',
      ],
      links: [
        { href: 'https://www.doh.gov.ae/-/media/A47D9907918943438EDB512BE9347AB8.ashx', label: 'DOH Healthcare Professionals Manual — official PDF' },
        { href: 'https://www.doh.gov.ae/en/faq', label: 'DOH FAQs — Department of Health Abu Dhabi' },
        { href: 'https://www.tamm.abudhabi/en/life-events/business/healthcare/healthcare-professionals/requestregistrationofnewlicenceforahealthcareprofessional', label: 'Issue a healthcare professional licence — TAMM (official)' },
      ],
    },
    {
      h: 'Northern Emirates and federal facilities (MOHAP)',
      p: [
        'MOHAP’s licensing service is used by facilities applying on behalf of professionals. Required documents are the passport, an introductory statement, insurance against medical errors, an experience certificate and, for doctors aged 60 and over, a physical and mental report.',
        'Conditions include a valid MOHAP professional evaluation, documents verified by an accepted third-party agency such as Dataflow, no gap in practice of more than 2 years (otherwise training details are required under the PQR), a clean professional track record for past work in the UAE, a valid facility licence, and the professional’s acceptance of the work invitation.',
        'MOHAP lists these fees for private facilities: AED 100 application fee for all professionals; licence fee AED 3,000 for doctors and AED 1,000 for nurses and technicians. Its stated processing time is 1 to 2 working days. Renewal needs CME in the same specialty, and its service fee is AED 3,000 for doctors and AED 1,000 for nurses, technicians and pharmacists, with a stated processing time of 1 working day.',
      ],
      links: [
        { href: 'https://mohap.gov.ae/en/w/licensing-or-re-licensing-of-health-professional', label: 'Licensing or re-licensing of a health professional — MOHAP (official)' },
        { href: 'https://mohap.gov.ae/en/w/renewal-of-health-professional-license', label: 'Renewal of health professional licence — MOHAP (official)' },
      ],
    },
    {
      h: 'The unified national licence',
      p: [
        'In February 2025 MOHAP announced a unified national platform for health licences, developed with all health authorities in the country. It aims to standardise licensing procedures and requirements, recognise assessments between government health authorities, and issue a standardised professional practice licence valid across the UAE.',
        'The announcement does not say whether existing DHA, DOH or MOHAP licences are replaced or continue alongside the new licence, so keep following the rules of the authority you are applying to and watch for updates from MOHAP.',
      ],
      links: [
        { href: 'https://mohap.gov.ae/en/w/mohap-launches-unified-national-platform-for-health-licenses-to-boost-healthcare-system-s-efficiency-and-competitiveness', label: 'MOHAP launches unified national platform for health licences — official announcement' },
      ],
    },
    {
      h: 'Beware of licence scams',
      p: [
        'Licensing is done only through the authority’s own portal: Sheryan for DHA, TAMM for DOH and MOHAP’s official systems. DHA states that manual applications and emails are not accepted. Never pay an agent who promises a licence without an assessment or verification.',
      ],
      links: [
        { href: '/tools/job-scam-checker', label: 'Check a job offer with the job scam checker' },
        { href: '/jobs/nurse-jobs-uae', label: 'Browse nurse jobs in UAE' },
        { href: '/jobs/hospital-jobs-in-dubai', label: 'Browse hospital jobs in Dubai' },
        { href: '/professionals', label: 'Professional forums for nurses and pharmacists' },
      ],
    },
    {
      h: 'How this guide was checked',
      p: [
        'Every requirement above is taken from documents published by DHA, DOH and MOHAP, read in December 2026. Figures the authorities do not publish in those documents, such as DOH fees and validity, are deliberately left out. Rules and fees change, so always confirm on the official portal before you apply. This guide is not legal or professional advice.',
      ],
    },
  ],
  faq: [
    { q: 'What is the difference between HAAD and DOH?', a: 'None in practice. DOH describes itself as “previously known as the Health Authority - Abu Dhabi (HAAD)”. A HAAD licence is now an Abu Dhabi DOH licence.' },
    { q: 'Which licence do I need to work in Dubai?', a: 'A DHA licence. All health professionals must be licensed to provide healthcare in Dubai. You apply through the Sheryan system, pass the DHA assessment unless exempt, and a DHA-licensed facility activates your registration.' },
    { q: 'Do I need an exam to get a DHA licence?', a: 'Yes, unless you are exempt. The DHA assessment is a computer-based test with Prometric and/or an oral assessment, depending on your category. You get three attempts.' },
    { q: 'Is a DHA registration the same as a licence?', a: 'No. The registration certificate is valid for one year and is not a permit to practise. A hiring facility must activate it into a licence first.' },
    { q: 'What is Dataflow and why is it needed?', a: 'Dataflow is the company that carries out Primary Source Verification: checking your education, experience and licences directly with the issuing institutions. DHA and DOH both use it, and DHA says a new report takes 15 working days from payment.' },
    { q: 'How many CPD points does a DHA licence need?', a: 'Each year: 40 for physicians and dentists, 20 for nurses, 10 for allied healthcare and TCAM, and 20 for pharmacists. At least 70% must be in your specialty.' },
    { q: 'Can I work in a hospital while my licence is expired?', a: 'No. DHA states clinical practice is not permitted while the professional licence is expired, and DOH suspends a licence automatically if it is not renewed by its expiry date.' },
    { q: 'Is there one licence valid across the whole UAE?', a: 'MOHAP announced a unified national platform in February 2025 that issues a standardised licence valid across the UAE. Its announcement does not say how existing DHA and DOH licences are affected, so follow the authority where you apply.' },
  ],
  related: [
    { href: '/jobs/nurse-jobs-uae', label: 'Nurse jobs in UAE' },
    { href: '/jobs/pharmacist-jobs-uae', label: 'Pharmacist jobs in UAE' },
    { href: '/jobs/doctor-jobs-dubai', label: 'Doctor jobs in Dubai' },
    { href: '/professionals', label: 'Professional forums' },
    { href: '/resources/uae-labour-law', label: 'UAE labour law guide' },
  ],
};

export const metadata: Metadata = {
  title: { absolute: 'DHA, DOH (HAAD) & MOHAP Licence UAE — Medical Guide' },
  description: g.intro,
  keywords: ['dha license', 'doh license', 'haad license', 'mohap license', 'medical license uae', 'dataflow uae', 'nurse license uae', 'doctor license dubai'],
  alternates: { canonical: `${SITE.url}${g.path}` },
};

export default function Page() {
  return <GuideView g={g} />;
}
