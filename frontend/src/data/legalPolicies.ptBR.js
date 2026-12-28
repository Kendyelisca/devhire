import { LEGAL_CONTACTS } from "./legalContacts";

export const legalPoliciesPtBR = [
  {
    slug: "privacy",
    category: "Privacidade",
    icon: "shield",
    title: "Política de Privacidade",
    description:
      "Entenda como a DevHire coleta, utiliza, protege e compartilha dados pessoais.",
    sections: [
      {
        title: "1. Sobre a DevHire e o controlador",
        paragraphs: [
          `A DevHire é uma plataforma de recrutamento operada por ${LEGAL_CONTACTS.operator}, pessoa física estabelecida no Brasil.`,
          `Para dados pessoais tratados sob responsabilidade da DevHire, questões de privacidade podem ser encaminhadas para ${LEGAL_CONTACTS.privacy}.`,
        ],
      },
      {
        title: "2. Dados pessoais coletados",
        paragraphs: [
          "Tratamos informações fornecidas durante o cadastro, incluindo nome, endereço de e-mail, credenciais e tipo de conta.",
          "Dependendo das funcionalidades utilizadas, podemos tratar perfis profissionais, competências, histórico profissional, currículos, candidaturas, informações de empregadores, mensagens e preferências.",
          "Informações técnicas podem incluir endereços IP, informações de sessão, registros de acesso e eventos de segurança.",
          "Os usuários devem evitar o envio desnecessário de dados pessoais sensíveis, documentos de identificação e informações financeiras.",
        ],
      },
      {
        title: "3. Finalidades e bases legais",
        paragraphs: [
          "Tratamos dados pessoais para fornecer serviços de gerenciamento de contas, busca de vagas, recrutamento, candidaturas e comunicação, quando necessários à prestação dos serviços solicitados.",
          "Atividades de segurança, prevenção de fraudes e proteção da plataforma podem fundamentar-se no legítimo interesse, quando apropriado, mediante avaliações e salvaguardas aplicáveis.",
          "Os dados também podem ser tratados para cumprimento de obrigações legais ou exercício regular de direitos.",
          "Quando necessário, o consentimento deve ser específico, informado e passível de revogação.",
        ],
      },
      {
        title: "4. Compartilhamento de dados",
        paragraphs: [
          "Quando candidatos enviam candidaturas, informações profissionais relevantes e currículos são disponibilizados aos representantes autorizados do empregador responsável pela vaga.",
          "Os empregadores podem atuar como controladores independentes em suas atividades de recrutamento.",
          "Prestadores de serviços podem tratar dados para fornecer hospedagem, bancos de dados, armazenamento de arquivos, envio de e-mails e segurança.",
          "A DevHire não autoriza a venda de informações de candidatos nem sua utilização para finalidades de recrutamento incompatíveis.",
          "Os dados podem ser divulgados quando exigido pela legislação aplicável.",
        ],
      },
      {
        title: "5. Segurança dos dados",
        paragraphs: [
          "A DevHire utiliza medidas destinadas a proteger dados pessoais contra acesso, divulgação, alteração e perda não autorizados.",
          "Essas medidas incluem proteção de senhas por hash, segurança de sessões, controle de acesso por função e mecanismos adicionais de autenticação administrativa.",
          "Nenhuma plataforma online pode garantir segurança absoluta.",
          `Possíveis vulnerabilidades podem ser comunicadas para ${LEGAL_CONTACTS.security}.`,
        ],
      },
      {
        title: "6. Retenção de dados",
        paragraphs: [
          "Os dados pessoais são mantidos pelo período razoavelmente necessário à prestação dos serviços, ao cumprimento de obrigações legais, à segurança e à resolução de conflitos.",
          "Solicitações de exclusão de conta são avaliadas conforme a legislação aplicável e os requisitos legítimos de retenção.",
          "Os períodos específicos de retenção e os procedimentos de exclusão de backups permanecem sujeitos à revisão operacional antes do lançamento público.",
        ],
      },
      {
        title: "7. Transferências internacionais",
        paragraphs: [
          "A DevHire foi desenvolvida para apoiar o recrutamento internacional. Empregadores e fornecedores de infraestrutura podem estar localizados fora do Brasil.",
          "As transferências internacionais devem observar os requisitos legais e mecanismos de proteção aplicáveis.",
          "A localização dos fornecedores de produção e os mecanismos de transferência devem ser confirmados antes do início do tratamento público de dados.",
        ],
      },
      {
        title: "8. Seus direitos de privacidade",
        paragraphs: [
          "Os titulares podem exercer os direitos aplicáveis de acesso, correção, exclusão, portabilidade, informação e demais direitos previstos na legislação de proteção de dados.",
          `Solicitações de privacidade podem ser encaminhadas para ${LEGAL_CONTACTS.privacy}.`,
          "Informações adicionais estão disponíveis na política LGPD e Direitos dos Titulares.",
        ],
      },
      {
        title: "9. Contato",
        paragraphs: [
          `Privacidade: ${LEGAL_CONTACTS.privacy}`,
          `Assuntos jurídicos: ${LEGAL_CONTACTS.legal}`,
          `Website: ${LEGAL_CONTACTS.website}`,
        ],
      },
    ],
  },
  {
    slug: "terms",
    category: "Jurídico",
    icon: "document",
    title: "Termos de Uso",
    description:
      "Conheça as condições e responsabilidades relacionadas ao uso da DevHire.",
    sections: [
      {
        title: "1. Sobre a DevHire",
        paragraphs: [
          `A DevHire é uma plataforma de recrutamento operada por ${LEGAL_CONTACTS.operator}, no Brasil.`,
          "A plataforma oferece ferramentas que conectam desenvolvedores e empregadores, sem garantir emprego, entrevistas ou sucesso no recrutamento.",
          "A DevHire não é parte dos contratos de trabalho celebrados independentemente entre candidatos e empregadores.",
        ],
      },
      {
        title: "2. Elegibilidade",
        paragraphs: [
          "Os usuários devem ter pelo menos 18 anos e capacidade legal para celebrar os acordos aplicáveis.",
          "Pessoas que realizam cadastros em nome de organizações devem possuir autorização adequada para representá-las.",
        ],
      },
      {
        title: "3. Responsabilidades da conta",
        paragraphs: [
          "Os usuários devem fornecer informações corretas e manter a confidencialidade de suas credenciais.",
          "A falsidade de identidade, o acesso não autorizado e os cadastros fraudulentos são proibidos.",
          "Os usuários devem comunicar prontamente suspeitas de atividades não autorizadas em suas contas.",
        ],
      },
      {
        title: "4. Responsabilidades dos candidatos",
        paragraphs: [
          "Os candidatos são responsáveis pela veracidade de seus perfis profissionais, currículos e informações de candidatura.",
          "Os candidatos devem avaliar independentemente os empregadores e as oportunidades antes de celebrar acordos.",
        ],
      },
      {
        title: "5. Responsabilidades dos empregadores",
        paragraphs: [
          "Os empregadores devem publicar oportunidades reais e fornecer informações corretas sobre o recrutamento.",
          "São responsáveis por suas decisões de contratação, contratos de trabalho e cumprimento da legislação trabalhista e de proteção de dados.",
          "Os dados dos candidatos não devem ser coletados ou utilizados para finalidades não autorizadas.",
        ],
      },
      {
        title: "6. Uso aceitável",
        paragraphs: [
          "Fraudes, assédio, discriminação ilegal, atividades maliciosas, coleta automatizada não autorizada e interferência no funcionamento da plataforma são proibidos.",
          "Os usuários devem cumprir as Diretrizes da Comunidade e a Política de Recrutamento.",
        ],
      },
      {
        title: "7. Restrições e recursos",
        paragraphs: [
          "A DevHire pode restringir conteúdos ou contas quando razoavelmente necessário para investigar abusos, proteger usuários ou cumprir obrigações legais.",
          `Os usuários podem solicitar a revisão de restrições pelo e-mail ${LEGAL_CONTACTS.support}.`,
          "Os direitos previstos na legislação permanecem preservados.",
        ],
      },
      {
        title: "8. Propriedade intelectual",
        paragraphs: [
          "Os usuários mantêm os direitos de propriedade aplicáveis sobre os conteúdos enviados.",
          "Os usuários autorizam a DevHire a tratar e exibir esses conteúdos somente na medida razoavelmente necessária à prestação dos serviços solicitados.",
          "A marca, o software e os materiais originais da DevHire são protegidos pela legislação de propriedade intelectual aplicável.",
        ],
      },
      {
        title: "9. Disponibilidade e responsabilidade",
        paragraphs: [
          "A disponibilidade da plataforma pode ser afetada por manutenção, falhas técnicas ou circunstâncias fora do controle razoável da DevHire.",
          "A DevHire não garante a exatidão de todos os anúncios publicados por empregadores.",
          "Nenhuma disposição destes termos exclui responsabilidades ou direitos do consumidor que não possam ser legalmente excluídos.",
        ],
      },
      {
        title: "10. Alterações e contato",
        paragraphs: [
          "Alterações relevantes destes termos serão comunicadas conforme exigido pela legislação aplicável.",
          `Dúvidas sobre estes termos podem ser encaminhadas para ${LEGAL_CONTACTS.legal}.`,
        ],
      },
    ],
  },
  {
    slug: "cookies",
    category: "Privacidade",
    icon: "cookie",
    title: "Política de Cookies",
    description:
      "Saiba como cookies e armazenamento local auxiliam no funcionamento da plataforma.",
    sections: [
      {
        title: "1. Cookies e armazenamento local",
        paragraphs: [
          "A DevHire utiliza cookies e armazenamento no navegador para manter sessões autenticadas e oferecer funcionalidades da plataforma.",
        ],
      },
      {
        title: "2. Cookies essenciais de autenticação",
        paragraphs: [
          "A autenticação em produção utiliza os cookies __Host-devhire-access e __Host-devhire-refresh.",
          "Esses cookies permitem requisições autenticadas e renovação segura de sessões.",
          "As credenciais de acesso possuem duração configurada de 15 minutos. As credenciais de renovação possuem duração configurada de sete dias, sujeitas à expiração antecipada ou revogação.",
          "Os cookies de autenticação em produção utilizam as proteções Secure, HttpOnly e SameSite.",
        ],
      },
      {
        title: "3. Armazenamento no navegador",
        paragraphs: [
          "A entrada devhire-session-id auxilia na coordenação das sessões entre abas do navegador.",
          "O armazenamento local também pode auxiliar na manutenção das preferências do aplicativo.",
          "O armazenamento local é diferente dos cookies, mas pode estar sujeito aos requisitos aplicáveis de privacidade.",
        ],
      },
      {
        title: "4. Rastreamento opcional",
        paragraphs: [
          "Tecnologias opcionais de análise e publicidade devem ser avaliadas antes de sua ativação.",
          "Quando exigido, o consentimento válido deve ser obtido antes da ativação de tecnologias opcionais de rastreamento.",
          "O inventário definitivo de cookies em produção será revisado antes do lançamento público.",
        ],
      },
      {
        title: "5. Gerenciamento de preferências",
        paragraphs: [
          "Os usuários podem gerenciar cookies e armazenamento por meio das configurações do navegador.",
          "A remoção de cookies essenciais pode exigir uma nova autenticação.",
          `Dúvidas podem ser encaminhadas para ${LEGAL_CONTACTS.privacy}.`,
        ],
      },
    ],
  },
  {
    slug: "data-protection",
    category: "Conformidade",
    icon: "lock",
    title: "LGPD e Direitos dos Titulares",
    description:
      "Conheça seus direitos relacionados à proteção de dados pessoais.",
    sections: [
      {
        title: "1. Princípios de proteção de dados",
        paragraphs: [
          "A DevHire está comprometida com o tratamento responsável de dados pessoais conforme a legislação aplicável, incluindo a Lei Geral de Proteção de Dados Pessoais, Lei nº 13.709/2018 (LGPD).",
          "Os dados pessoais devem ser tratados para finalidades legítimas, específicas e transparentes, com medidas de proteção adequadas.",
        ],
      },
      {
        title: "2. Seus direitos",
        paragraphs: [
          "Observadas as condições legais aplicáveis, os titulares podem solicitar confirmação da existência de tratamento, acesso aos dados e correção de informações inexatas.",
          "Os direitos também podem incluir anonimização, bloqueio, eliminação, portabilidade, informações sobre compartilhamento e revogação do consentimento.",
          "Os titulares podem solicitar a revisão de decisões tomadas unicamente com base em tratamento automatizado que afetem seus interesses, quando aplicável.",
        ],
      },
      {
        title: "3. Bases legais",
        paragraphs: [
          "O tratamento de dados pessoais deve fundamentar-se em base legal adequada, incluindo execução de contrato, cumprimento de obrigação legal, legítimo interesse ou consentimento, quando aplicável.",
          "A aceitação dos Termos de Uso não constitui consentimento genérico para todo tratamento de dados pessoais.",
        ],
      },
      {
        title: "4. Exercício dos direitos",
        paragraphs: [
          `Encaminhe solicitações de privacidade e exercício de direitos para ${LEGAL_CONTACTS.privacy}.`,
          "Forneça informações suficientes para identificar sua conta e descrever a solicitação.",
          "Uma verificação adicional de identidade pode ser necessária para evitar divulgação não autorizada.",
          "As solicitações serão tratadas conforme os requisitos e prazos legais aplicáveis.",
          "Nos termos da LGPD, a confirmação da existência de tratamento e o acesso aos dados podem ser fornecidos imediatamente em formato simplificado ou mediante declaração completa em até 15 dias, conforme aplicável.",
        ],
      },
      {
        title: "5. Exclusão de conta",
        paragraphs: [
          `Solicitações de exclusão de conta podem ser enviadas para ${LEGAL_CONTACTS.privacy}.`,
          "Os dados serão eliminados ou tratados conforme os direitos aplicáveis e as obrigações legais de retenção.",
          "Os empregadores podem manter informações independentemente quando possuírem base legal adequada.",
        ],
      },
      {
        title: "6. Autoridade supervisora",
        paragraphs: [
          "Os titulares podem recorrer à Autoridade Nacional de Proteção de Dados (ANPD) ou a outra autoridade competente, conforme a legislação aplicável.",
          "Informações oficiais estão disponíveis em https://www.gov.br/anpd.",
        ],
      },
      {
        title: "7. Contato de privacidade",
        paragraphs: [
          `Operador da plataforma: ${LEGAL_CONTACTS.operator}`,
          `Solicitações de privacidade: ${LEGAL_CONTACTS.privacy}`,
          `Assuntos jurídicos: ${LEGAL_CONTACTS.legal}`,
        ],
      },
    ],
  },
  {
    slug: "community",
    category: "Confiança e Segurança",
    icon: "users",
    title: "Diretrizes da Comunidade",
    description:
      "Ajude a manter uma comunidade de recrutamento segura, profissional e respeitosa.",
    sections: [
      {
        title: "1. Respeito aos usuários",
        paragraphs: [
          "Trate desenvolvedores, recrutadores e demais usuários com profissionalismo e respeito.",
          "Assédio, ameaças, discriminação ilegal e comunicações abusivas são proibidos.",
        ],
      },
      {
        title: "2. Autenticidade",
        paragraphs: [
          "Não utilize identidades falsas, apresente qualificações enganosas ou crie perfis empresariais fraudulentos.",
          "As informações compartilhadas na DevHire devem ser corretas e relevantes ao recrutamento profissional.",
        ],
      },
      {
        title: "3. Proteção de dados pessoais",
        paragraphs: [
          "Não publique informações privadas de terceiros sem autorização legal.",
          "A coleta automatizada, extração, distribuição e utilização indevida de dados pessoais sem autorização são proibidas.",
        ],
      },
      {
        title: "4. Prevenção de fraudes e abusos",
        paragraphs: [
          "Golpes, phishing, arquivos maliciosos, spam e tentativas de comprometer a segurança da plataforma são proibidos.",
          `Denuncie atividades suspeitas pelas ferramentas disponíveis ou pelo e-mail ${LEGAL_CONTACTS.abuse}.`,
          `Vulnerabilidades de segurança podem ser comunicadas para ${LEGAL_CONTACTS.security}.`,
        ],
      },
      {
        title: "5. Aplicação das regras e recursos",
        paragraphs: [
          "Violações podem resultar em restrições de conteúdo, suspensão de contas ou outras medidas proporcionais.",
          `Os usuários podem solicitar a revisão de decisões de moderação pelo e-mail ${LEGAL_CONTACTS.support}.`,
          "A aplicação das regras permanece sujeita aos requisitos legais aplicáveis.",
        ],
      },
    ],
  },
  {
    slug: "recruitment",
    category: "Confiança e Segurança",
    icon: "briefcase",
    title: "Política de Recrutamento",
    description:
      "Conheça os padrões de contratação transparente, legal e responsável na DevHire.",
    sections: [
      {
        title: "1. Oportunidades reais",
        paragraphs: [
          "Os empregadores devem publicar oportunidades reais de emprego ou contratação.",
          "Descrições de vagas, informações salariais, localizações e modalidades de trabalho não devem ser enganosas.",
          "Vagas falsas e esquemas fraudulentos de recrutamento são proibidos.",
        ],
      },
      {
        title: "2. Recrutamento justo",
        paragraphs: [
          "Os empregadores devem cumprir a legislação trabalhista e antidiscriminatória aplicável.",
          "As decisões de recrutamento devem basear-se em qualificações relevantes e requisitos legítimos da vaga.",
        ],
      },
      {
        title: "3. Dados dos candidatos",
        paragraphs: [
          "Os dados dos candidatos devem ser tratados legalmente e utilizados somente para finalidades autorizadas de recrutamento.",
          "Os empregadores não devem vender dados de candidatos nem utilizá-los para publicidade não relacionada, bancos de dados não autorizados ou outras finalidades incompatíveis.",
          "Os empregadores permanecem responsáveis por suas obrigações independentes de proteção de dados.",
        ],
      },
      {
        title: "4. Taxas de recrutamento",
        paragraphs: [
          "Os empregadores não devem exigir taxas ou depósitos dos candidatos para se candidatar a vagas, obter entrevistas ou conseguir emprego por meio da DevHire.",
          "Solicitações fraudulentas de pagamentos, credenciais financeiras ou informações sensíveis desnecessárias são proibidas.",
        ],
      },
      {
        title: "5. Comunicação profissional",
        paragraphs: [
          "As comunicações de recrutamento devem permanecer relevantes, respeitosas e profissionais.",
          "Publicidade não solicitada, assédio e ofertas enganosas são proibidos.",
        ],
      },
      {
        title: "6. Responsabilidade dos empregadores",
        paragraphs: [
          "Os empregadores permanecem responsáveis por suas práticas de recrutamento, decisões de contratação e contratos de trabalho.",
          "A DevHire pode investigar violações denunciadas e restringir anúncios ou contas quando apropriado.",
          `Atividades suspeitas de recrutamento podem ser denunciadas para ${LEGAL_CONTACTS.abuse}.`,
        ],
      },
    ],
  },
];
