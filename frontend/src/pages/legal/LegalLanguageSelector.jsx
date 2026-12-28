import { Link } from "react-router-dom";
import {
  LEGAL_LANGUAGES,
  legalPath,
} from "../../data/legalLanguage";

export default function LegalLanguageSelector({
  language = "en",
  slug,
}) {
  return (
    <nav
      className="legal-language-selector"
      aria-label={
        language === "pt-BR" ? "Idioma" : "Language"
      }
    >
      {LEGAL_LANGUAGES.map((item) => (
        <Link
          key={item.code}
          to={legalPath(slug, item.code)}
          className={`legal-language-option${
            language === item.code ? " active" : ""
          }`}
          lang={item.code}
          hrefLang={item.code}
          aria-label={item.label}
          aria-current={
            language === item.code ? "true" : undefined
          }
        >
          {item.shortLabel}
        </Link>
      ))}
    </nav>
  );
}
