import { useEffect } from "react";
import {
  Link,
  NavLink,
  useParams,
  useSearchParams,
} from "react-router-dom";

import MainNavbar from "../../components/MainNavbar";
import Footer from "../../components/Footer";

import {
  LEGAL_VERSION,
  getLegalPolicies,
  getLegalPolicy,
} from "../../data/legalPolicies";

import {
  getLegalLanguage,
  legalPath,
} from "../../data/legalLanguage";

import { LegalIcon } from "./LegalCenterPage";
import LegalLanguageSelector from "./LegalLanguageSelector";

import "./Legal.css";

function renderLegalParagraph(paragraph) {
  const parts = paragraph.split(
    /([a-zA-Z0-9._%+-]+@devhire\.pro|https:\/\/[^\s]+)/g
  );

  return parts.map((part, index) => {
    if (/^[a-zA-Z0-9._%+-]+@devhire\.pro$/.test(part)) {
      return (
        <a
          key={index}
          className="legal-inline-link"
          href={`mailto:${part}`}
        >
          {part}
        </a>
      );
    }

    if (part.startsWith("https://")) {
      const url = part.replace(/[.,;!?]+$/, "");
      const suffix = part.slice(url.length);

      return (
        <span key={index}>
          <a
            className="legal-inline-link"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {url}
          </a>
          {suffix}
        </span>
      );
    }

    return part;
  });
}

export default function LegalDocumentPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();

  const language = getLegalLanguage(searchParams);
  const isPortuguese = language === "pt-BR";

  const legalPolicies = getLegalPolicies(language);
  const policy = getLegalPolicy(slug, language);

  const labels = isPortuguese
    ? {
        home: "Início",
        center: "Central Jurídica e de Confiança",
        breadcrumb: "Navegação estrutural",
        notFound: "Política não encontrada",
        unavailable: "O documento jurídico solicitado não está disponível.",
        returnToCenter: "Voltar à Central Jurídica",
        documents: "DOCUMENTOS JURÍDICOS",
        navigation: "Documentos jurídicos",
        allPolicies: "Todas as políticas",
        version: "Versão",
        draft: "Versão preliminar",
        draftTitle: "Documento em revisão",
        draftDescription:
          "Esta política está em preparação e revisão. Sua data de vigência será definida antes do lançamento público.",
        contents: "Sumário",
        onThisPage: "Nesta página",
        back: "Voltar à Central Jurídica",
      }
    : {
        home: "Home",
        center: "Legal & Trust Center",
        breadcrumb: "Breadcrumb",
        notFound: "Policy not found",
        unavailable: "The requested legal document is unavailable.",
        returnToCenter: "Return to Legal Center",
        documents: "LEGAL DOCUMENTS",
        navigation: "Legal documents",
        allPolicies: "All policies",
        version: "Version",
        draft: "Pre-launch draft",
        draftTitle: "Draft document",
        draftDescription:
          "This policy is under preparation and review. Its effective date will be established before public launch.",
        contents: "Table of contents",
        onThisPage: "On this page",
        back: "Back to Legal & Trust Center",
      };

  useEffect(() => {
    const previousTitle = document.title;

    document.title = policy
      ? `${policy.title} | DevHire`
      : `${labels.notFound} | DevHire`;

    window.scrollTo(0, 0);

    return () => {
      document.title = previousTitle;
    };
  }, [policy, labels.notFound]);

  return (
    <div className="legal-page">
      <MainNavbar />

      <main className="legal-container" lang={language}>
        <LegalLanguageSelector
          language={language}
          slug={slug}
        />

        <nav
          className="legal-breadcrumb"
          aria-label={labels.breadcrumb}
        >
          <Link to="/">{labels.home}</Link>

          <span aria-hidden="true">/</span>

          <Link to={legalPath(null, language)}>
            {labels.center}
          </Link>

          <span aria-hidden="true">/</span>

          <span aria-current="page">
            {policy?.title || labels.notFound}
          </span>
        </nav>

        {!policy ? (
          <section className="legal-empty">
            <h1>{labels.notFound}</h1>

            <p>{labels.unavailable}</p>

            <Link
              className="btn btn-primary"
              to={legalPath(null, language)}
            >
              {labels.returnToCenter}
            </Link>
          </section>
        ) : (
          <div className="legal-document-layout">
            <aside className="legal-sidebar">
              <span className="legal-kicker">
                {labels.documents}
              </span>

              <nav aria-label={labels.navigation}>
                {legalPolicies.map((item) => (
                  <NavLink
                    key={item.slug}
                    to={legalPath(item.slug, language)}
                    end
                    className={({ isActive }) =>
                      `legal-sidebar-link${isActive ? " active" : ""}`
                    }
                  >
                    <LegalIcon name={item.icon} />
                    <span>{item.title}</span>
                  </NavLink>
                ))}
              </nav>

              <Link
                className="legal-back-link"
                to={legalPath(null, language)}
              >
                &larr; {labels.allPolicies}
              </Link>
            </aside>

            <article className="legal-document">
              <header className="legal-document-header">
                <div className="legal-card-icon">
                  <LegalIcon name={policy.icon} />
                </div>

                <span className="legal-kicker">
                  {policy.category}
                </span>

                <h1>{policy.title}</h1>

                <p>{policy.description}</p>

                <div className="legal-document-meta">
                  <span>
                    {labels.version} {LEGAL_VERSION}
                  </span>

                  <span>{labels.draft}</span>
                </div>
              </header>

              <div className="legal-draft-notice" role="note">
                <strong>{labels.draftTitle}</strong>

                <p>{labels.draftDescription}</p>
              </div>

              <nav
                className="legal-contents"
                aria-label={labels.contents}
              >
                <h2>{labels.onThisPage}</h2>

                {policy.sections.map((section, index) => (
                  <a
                    key={section.title}
                    href={`#section-${index + 1}`}
                  >
                    {section.title}
                  </a>
                ))}
              </nav>

              <div className="legal-document-body">
                {policy.sections.map((section, index) => (
                  <section
                    key={section.title}
                    id={`section-${index + 1}`}
                    className="legal-document-section"
                  >
                    <h2>{section.title}</h2>

                    {section.paragraphs.map((paragraph, i) => (
                      <p key={i}>
                        {renderLegalParagraph(paragraph)}
                      </p>
                    ))}
                  </section>
                ))}
              </div>

              <div className="legal-document-end">
                <Link to={legalPath(null, language)}>
                  &larr; {labels.back}
                </Link>
              </div>
            </article>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
