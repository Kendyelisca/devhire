import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import MainNavbar from "../../components/MainNavbar";
import Footer from "../../components/Footer";
import { getLegalPolicies } from "../../data/legalPolicies";
import { getLegalLanguage, legalPath } from "../../data/legalLanguage";
import LegalLanguageSelector from "./LegalLanguageSelector";
import "./Legal.css";

export function LegalIcon({ name }) {
  const paths = {
    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    document: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6M8 13h8M8 17h8" />
      </>
    ),
    cookie: (
      <>
        <path d="M12 2a10 10 0 1 0 10 10 5 5 0 0 1-5-5 5 5 0 0 1-5-5Z" />
        <path d="M8 9h.01M15 15h.01M9 16h.01" />
      </>
    ),
    lock: (
      <>
        <rect x="4" y="11" width="16" height="11" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4M12 15v3" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 22v-3a7 7 0 0 1 14 0v3M17 3a4 4 0 0 1 0 8M22 22v-3a7 7 0 0 0-4-6" />
      </>
    ),
    briefcase: (
      <>
        <rect x="2" y="7" width="20" height="14" rx="2" />
        <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 12h20M12 12v3" />
      </>
    ),
  };

  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.document}
    </svg>
  );
}

export default function LegalCenterPage() {
  const [searchParams] = useSearchParams();
  const language = getLegalLanguage(searchParams);
  const isPortuguese = language === "pt-BR";
  const legalPolicies = getLegalPolicies(language);
  useEffect(() => {
    const previousTitle = document.title;
    document.title = isPortuguese
      ? "Central Jurídica e de Confiança | DevHire"
      : "Legal & Trust Center | DevHire";
    window.scrollTo(0, 0);

    return () => {
      document.title = previousTitle;
    };
  }, [isPortuguese]);

  return (
    <div className="legal-page">
      <MainNavbar />

      <main className="legal-container" lang={language}>
        <LegalLanguageSelector language={language} />
        <section className="legal-hero">
          <div className="legal-hero-icon">
            <LegalIcon name="shield" />
          </div>

          <span className="legal-kicker">
            {isPortuguese ? "CENTRAL JURÍDICA E DE CONFIANÇA" : "DEVHIRE LEGAL & TRUST CENTER"}
          </span>

          <h1>
            {isPortuguese ? "Construído com confiança." : "Built on trust."}
            <br />
            <span className="gradient-text">
              {isPortuguese ? "Pensado para pessoas." : "Designed for people."}
            </span>
          </h1>

          <p>
            {isPortuguese ? "Transparência, privacidade e recrutamento responsável. Conheça os princípios e políticas que orientam a DevHire." : "Transparency, privacy and responsible recruitment. Explore the principles and policies that guide the DevHire platform."}
          </p>
        </section>

        <div className="legal-draft-notice" role="note">
          <strong>{isPortuguese ? "Políticas em revisão" : "Pre-launch policy drafts"}</strong>
          <p>
            {isPortuguese ? "Estes documentos estão sendo preparados para o lançamento público e permanecem sujeitos a revisão e atualizações." : "These documents are being prepared for our public launch and remain subject to review and updates."}
          </p>
        </div>

        <section
          className="legal-policy-grid"
          aria-label={isPortuguese ? "Políticas da DevHire" : "DevHire policies"}
        >
          {legalPolicies.map((policy) => (
            <Link
              className="legal-policy-card"
              key={policy.slug}
              to={legalPath(policy.slug, language)}
            >
              <div className="legal-card-top">
                <span className="legal-card-icon">
                  <LegalIcon name={policy.icon} />
                </span>

                <span className="legal-category">
                  {policy.category}
                </span>
              </div>

              <h2>{policy.title}</h2>
              <p>{policy.description}</p>

              <span className="legal-read-link">
                {isPortuguese ? "Ler política" : "Read policy"} <span aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </section>

        <section className="legal-commitment">
          <div className="legal-card-icon">
            <LegalIcon name="lock" />
          </div>

          <div>
            <h2>{isPortuguese ? "Nosso compromisso com o recrutamento responsável" : "Our commitment to responsible recruitment"}</h2>

            <p>
              {isPortuguese ? "Acreditamos que as oportunidades profissionais devem ser construídas com transparência, respeito e tratamento responsável dos dados pessoais." : "We believe professional opportunities should be built on transparency, respect and responsible handling of personal information."}
            </p>

            <Link to={legalPath("data-protection", language)}>
              {isPortuguese ? "Conheça seus direitos" : "Learn about your data rights"} →
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
