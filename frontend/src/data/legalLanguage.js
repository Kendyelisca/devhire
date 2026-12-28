export const LEGAL_LANGUAGES = Object.freeze([
  { code: "en", label: "English", shortLabel: "EN" },
  { code: "pt-BR", label: "Português", shortLabel: "PT-BR" },
]);

export const DEFAULT_LEGAL_LANGUAGE = "en";

export function normalizeLegalLanguage(language) {
  return language === "pt-BR" ? "pt-BR" : "en";
}

export function getLegalLanguage(searchParams) {
  return normalizeLegalLanguage(searchParams.get("lang"));
}

export function legalPath(slug, language = "en") {
  const path = slug ? `/legal/${slug}` : "/legal";

  return normalizeLegalLanguage(language) === "pt-BR"
    ? `${path}?lang=pt-BR`
    : path;
}
