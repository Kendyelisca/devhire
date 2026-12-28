import { legalPoliciesPtBR } from "./legalPolicies.ptBR";
import { LEGAL_CONTACTS } from "./legalContacts";

export const LEGAL_VERSION = "0.2.0";

export const legalPolicies = [
  {
    slug: "privacy",
    category: "Privacy",
    icon: "shield",
    title: "Privacy Policy",
    description:
      "Understand how DevHire collects, uses, protects and shares personal information.",
    sections: [
      {
        title: "1. About DevHire and the data controller",
        paragraphs: [
          `DevHire is a recruitment platform operated by ${LEGAL_CONTACTS.operator}, an individual based in Brazil.`,
          `For personal data processed under DevHire's control, privacy inquiries may be directed to ${LEGAL_CONTACTS.privacy}.`,
        ],
      },
      {
        title: "2. Information we collect",
        paragraphs: [
          "We process information provided during registration, including names, email addresses, account credentials and account roles.",
          "Depending on the features used, we may process professional profiles, skills, employment history, resumes, applications, employer information, messages and account preferences.",
          "Technical information may include IP addresses, session information, access records and security-related events.",
          "Users should avoid submitting unnecessary sensitive personal information, government identification documents or financial information.",
        ],
      },
      {
        title: "3. Purposes and legal bases",
        paragraphs: [
          "We process personal information to provide account management, job discovery, recruitment, applications and communication services where necessary to perform the requested services.",
          "Security, fraud prevention and platform integrity activities may rely on legitimate interests where appropriate, subject to applicable safeguards and assessments.",
          "Information may also be processed to comply with legal obligations or exercise rights in legal proceedings.",
          "Where consent is required, it must be specific, informed and capable of being withdrawn.",
        ],
      },
      {
        title: "4. Information sharing",
        paragraphs: [
          "When candidates submit applications, relevant professional information and resumes are made available to authorized representatives of the recruiting employer.",
          "Employers may act as independent data controllers for their recruitment activities.",
          "Service providers may process information to support hosting, databases, file storage, email delivery and platform security.",
          "DevHire does not authorize the sale of candidate information or its use for unrelated recruitment purposes.",
          "Information may be disclosed when required by applicable law.",
        ],
      },
      {
        title: "5. Data security",
        paragraphs: [
          "DevHire uses safeguards designed to protect personal information against unauthorized access, disclosure, alteration and loss.",
          "These include password hashing, session security, role-based access controls and additional administrative authentication measures.",
          "No online platform can guarantee absolute security.",
          `Suspected security vulnerabilities may be reported to ${LEGAL_CONTACTS.security}.`,
        ],
      },
      {
        title: "6. Data retention",
        paragraphs: [
          "Personal information is retained only for as long as reasonably necessary to provide services, meet legal obligations, maintain security and resolve disputes.",
          "Account deletion requests are assessed according to applicable law and legitimate retention requirements.",
          "Detailed retention periods and backup deletion procedures remain subject to operational review before public launch.",
        ],
      },
      {
        title: "7. International data transfers",
        paragraphs: [
          "DevHire is designed to support international recruitment. Employers and infrastructure providers may be located outside Brazil.",
          "International transfers must comply with applicable data protection requirements and appropriate transfer safeguards.",
          "The production provider locations and applicable transfer mechanisms must be confirmed before public processing begins.",
        ],
      },
      {
        title: "8. Your privacy rights",
        paragraphs: [
          "Individuals may exercise applicable rights of access, correction, deletion, portability, information and other rights established by data protection law.",
          `Privacy requests may be submitted to ${LEGAL_CONTACTS.privacy}.`,
          "Additional information is available in our LGPD and Data Rights policy.",
        ],
      },
      {
        title: "9. Contact",
        paragraphs: [
          `Privacy: ${LEGAL_CONTACTS.privacy}`,
          `Legal matters: ${LEGAL_CONTACTS.legal}`,
          `Website: ${LEGAL_CONTACTS.website}`,
        ],
      },
    ],
  },
  {
    slug: "terms",
    category: "Legal",
    icon: "document",
    title: "Terms of Service",
    description:
      "The conditions and responsibilities associated with using DevHire.",
    sections: [
      {
        title: "1. About DevHire",
        paragraphs: [
          `DevHire is a recruitment platform operated by ${LEGAL_CONTACTS.operator} in Brazil.`,
          "DevHire provides tools that connect developers and employers but does not guarantee employment, interviews or successful recruitment.",
          "DevHire is not a party to employment agreements independently entered into between candidates and employers.",
        ],
      },
      {
        title: "2. Eligibility",
        paragraphs: [
          "Users must be at least 18 years old and legally capable of entering into applicable agreements.",
          "Individuals registering on behalf of organizations must have appropriate authorization to represent those organizations.",
        ],
      },
      {
        title: "3. Account responsibilities",
        paragraphs: [
          "Users must provide accurate information and maintain the confidentiality of their credentials.",
          "Account impersonation, unauthorized access and fraudulent registrations are prohibited.",
          "Users should promptly report suspected unauthorized account activity.",
        ],
      },
      {
        title: "4. Candidate responsibilities",
        paragraphs: [
          "Candidates are responsible for the accuracy of their professional profiles, resumes and application information.",
          "Candidates should independently evaluate employers and employment opportunities before entering into agreements.",
        ],
      },
      {
        title: "5. Employer responsibilities",
        paragraphs: [
          "Employers must publish genuine opportunities and provide accurate recruitment information.",
          "Employers are responsible for their hiring decisions, employment agreements and compliance with applicable employment and data protection laws.",
          "Candidate information must not be collected or used for unauthorized purposes.",
        ],
      },
      {
        title: "6. Acceptable use",
        paragraphs: [
          "Fraud, harassment, unlawful discrimination, malicious activity, unauthorized scraping and interference with platform operations are prohibited.",
          "Users must comply with the Community Guidelines and Recruitment Policy.",
        ],
      },
      {
        title: "7. Account restrictions and appeals",
        paragraphs: [
          "DevHire may restrict content or accounts where reasonably necessary to investigate abuse, protect users or comply with legal obligations.",
          `Users may request a review of account restrictions by contacting ${LEGAL_CONTACTS.support}.`,
          "Applicable statutory rights remain unaffected.",
        ],
      },
      {
        title: "8. Intellectual property",
        paragraphs: [
          "Users retain applicable ownership rights in the content they submit.",
          "Users authorize DevHire to process and display submitted content only as reasonably necessary to provide requested platform functionality.",
          "DevHire branding, software and original platform materials are protected by applicable intellectual property laws.",
        ],
      },
      {
        title: "9. Service availability and liability",
        paragraphs: [
          "Platform availability may be affected by maintenance, technical failures or circumstances outside DevHire's reasonable control.",
          "DevHire does not guarantee the accuracy of every employer-published listing.",
          "Nothing in these terms excludes liability or consumer protections that cannot lawfully be excluded.",
        ],
      },
      {
        title: "10. Changes and contact",
        paragraphs: [
          "Material changes to these terms will be communicated as required by applicable law.",
          `Questions concerning these terms may be directed to ${LEGAL_CONTACTS.legal}.`,
        ],
      },
    ],
  },
  {
    slug: "cookies",
    category: "Privacy",
    icon: "cookie",
    title: "Cookie Policy",
    description:
      "Learn how cookies and browser storage support platform functionality.",
    sections: [
      {
        title: "1. Cookies and browser storage",
        paragraphs: [
          "DevHire uses cookies and browser storage to maintain authenticated sessions and support platform functionality.",
        ],
      },
      {
        title: "2. Essential authentication cookies",
        paragraphs: [
          "Production authentication uses the __Host-devhire-access and __Host-devhire-refresh cookies.",
          "These cookies support authenticated requests and secure session renewal.",
          "Access credentials have a configured lifetime of 15 minutes. Refresh credentials have a configured lifetime of seven days, subject to earlier expiration or revocation.",
          "Production authentication cookies use Secure, HttpOnly and SameSite protections.",
        ],
      },
      {
        title: "3. Local browser storage",
        paragraphs: [
          "The devhire-session-id browser storage entry helps coordinate account sessions across browser tabs.",
          "Browser storage may also support application preferences.",
          "Browser storage is distinct from cookies but may be subject to applicable privacy requirements.",
        ],
      },
      {
        title: "4. Optional tracking",
        paragraphs: [
          "Optional analytics and advertising technologies must be assessed before activation.",
          "Where consent is required, optional tracking must not be activated before valid consent is obtained.",
          "The final production cookie inventory will be reviewed before public launch.",
        ],
      },
      {
        title: "5. Managing preferences",
        paragraphs: [
          "Users can manage cookies and browser storage through their browser settings.",
          "Removing essential authentication cookies may require signing in again.",
          `Questions may be directed to ${LEGAL_CONTACTS.privacy}.`,
        ],
      },
    ],
  },
  {
    slug: "data-protection",
    category: "Compliance",
    icon: "lock",
    title: "LGPD & Data Rights",
    description:
      "Understand your personal data rights under applicable privacy laws.",
    sections: [
      {
        title: "1. Data protection principles",
        paragraphs: [
          "DevHire is committed to responsible personal data processing in accordance with applicable law, including Brazil's General Personal Data Protection Law, Law No. 13,709/2018 (LGPD).",
          "Personal data must be processed for legitimate, specific and transparent purposes with appropriate safeguards.",
        ],
      },
      {
        title: "2. Your rights",
        paragraphs: [
          "Subject to applicable legal conditions, individuals may request confirmation of processing, access to personal data and correction of inaccurate information.",
          "Rights may also include anonymization, blocking, deletion, portability, information about data sharing and withdrawal of consent.",
          "Individuals may request review of decisions based solely on automated processing that affect their interests, where applicable.",
        ],
      },
      {
        title: "3. Legal bases",
        paragraphs: [
          "Personal data processing must rely on an appropriate legal basis, including contractual necessity, legal obligations, legitimate interests or consent where applicable.",
          "Acceptance of the Terms of Service does not constitute blanket consent to all personal data processing.",
        ],
      },
      {
        title: "4. Exercising your rights",
        paragraphs: [
          `Submit privacy and data rights requests to ${LEGAL_CONTACTS.privacy}.`,
          "Include sufficient information to identify your account and describe the requested action.",
          "Additional identity verification may be required to prevent unauthorized disclosure.",
          "Requests will be handled according to applicable legal requirements and deadlines.",
          "Under the LGPD, confirmation of processing and access may be provided immediately in simplified form or through a complete declaration within 15 days, as applicable.",
        ],
      },
      {
        title: "5. Account deletion",
        paragraphs: [
          `Account deletion requests may be submitted to ${LEGAL_CONTACTS.privacy}.`,
          "Information will be deleted or otherwise handled in accordance with applicable rights and lawful retention requirements.",
          "Employers may retain information independently where they have an appropriate legal basis.",
        ],
      },
      {
        title: "6. Supervisory authority",
        paragraphs: [
          "Individuals may contact the Brazilian National Data Protection Authority (ANPD) or another competent authority in accordance with applicable law.",
          "Official ANPD information is available at https://www.gov.br/anpd.",
        ],
      },
      {
        title: "7. Privacy contact",
        paragraphs: [
          `Platform operator: ${LEGAL_CONTACTS.operator}`,
          `Privacy requests: ${LEGAL_CONTACTS.privacy}`,
          `Legal inquiries: ${LEGAL_CONTACTS.legal}`,
        ],
      },
    ],
  },
  {
    slug: "community",
    category: "Trust & Safety",
    icon: "users",
    title: "Community Guidelines",
    description:
      "Help maintain a safe, professional and respectful recruitment community.",
    sections: [
      {
        title: "1. Respect other users",
        paragraphs: [
          "Treat developers, recruiters and other users professionally and respectfully.",
          "Harassment, threats, unlawful discrimination and abusive communications are prohibited.",
        ],
      },
      {
        title: "2. Be authentic",
        paragraphs: [
          "Do not impersonate individuals, misrepresent qualifications or create fraudulent company profiles.",
          "Information shared on DevHire must be accurate and relevant to professional recruitment.",
        ],
      },
      {
        title: "3. Protect personal information",
        paragraphs: [
          "Do not publish another person's private information without lawful authorization.",
          "Unauthorized scraping, harvesting, distribution and misuse of personal information are prohibited.",
        ],
      },
      {
        title: "4. Prevent fraud and abuse",
        paragraphs: [
          "Scams, phishing, malicious files, spam and attempts to compromise platform security are prohibited.",
          `Report suspicious activities through available reporting tools or contact ${LEGAL_CONTACTS.abuse}.`,
          `Security vulnerabilities may be reported to ${LEGAL_CONTACTS.security}.`,
        ],
      },
      {
        title: "5. Enforcement and appeals",
        paragraphs: [
          "Violations may result in content restrictions, account suspension or other proportionate measures.",
          `Users may request a review of moderation decisions through ${LEGAL_CONTACTS.support}.`,
          "Enforcement remains subject to applicable legal requirements.",
        ],
      },
    ],
  },
  {
    slug: "recruitment",
    category: "Trust & Safety",
    icon: "briefcase",
    title: "Recruitment Policy",
    description:
      "Standards for transparent, lawful and responsible hiring on DevHire.",
    sections: [
      {
        title: "1. Genuine opportunities",
        paragraphs: [
          "Employers must publish genuine employment or contractual opportunities.",
          "Job descriptions, compensation information, locations and employment arrangements must not be misleading.",
          "Fake vacancies and fraudulent recruitment schemes are prohibited.",
        ],
      },
      {
        title: "2. Fair recruitment",
        paragraphs: [
          "Employers must comply with applicable employment and anti-discrimination laws.",
          "Recruitment decisions should be based on relevant qualifications and legitimate job requirements.",
        ],
      },
      {
        title: "3. Candidate information",
        paragraphs: [
          "Candidate information must be handled lawfully and used only for authorized recruitment purposes.",
          "Employers must not sell candidate information or use it for unrelated marketing, unauthorized databases or other incompatible purposes.",
          "Employers remain responsible for their independent data protection obligations.",
        ],
      },
      {
        title: "4. Recruitment fees",
        paragraphs: [
          "Employers must not require candidates to pay fees or deposits to apply for jobs, obtain interviews or secure employment through DevHire.",
          "Requests for fraudulent payments, financial credentials or unnecessary sensitive information are prohibited.",
        ],
      },
      {
        title: "5. Professional communication",
        paragraphs: [
          "Recruitment communications must remain relevant, respectful and professional.",
          "Unsolicited advertising, harassment and misleading offers are prohibited.",
        ],
      },
      {
        title: "6. Employer accountability",
        paragraphs: [
          "Employers remain responsible for their recruitment practices, hiring decisions and employment agreements.",
          "DevHire may investigate reported violations and restrict listings or accounts where appropriate.",
          `Suspicious recruitment activity may be reported to ${LEGAL_CONTACTS.abuse}.`,
        ],
      },
    ],
  },
];

export function getLegalPolicies(language = "en") {
  return language === "pt-BR"
    ? legalPoliciesPtBR
    : legalPolicies;
}

export function getLegalPolicy(slug, language = "en") {
  return getLegalPolicies(language).find(
    (policy) => policy.slug === slug
  );
}
