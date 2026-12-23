// Os dois idiomas do site. O português fica na raiz (/) e o inglês em /en/.
// Cada componente descobre o idioma pelo endereço da página (idiomaDe) e pega os textos daqui (textos[idioma]).
// Para mudar um texto, edite os dois idiomas juntos.

export type Idioma = 'pt' | 'en';

export const idiomaDe = (url: URL): Idioma => (url.pathname === '/en' || url.pathname.startsWith('/en/') ? 'en' : 'pt');

// Caminho de uma página no idioma pedido: a home e os estudos de caso
export const caminho = (idioma: Idioma, destino: '' | `#${string}` | `projeto:${string}`) => {
  if (destino.startsWith('projeto:')) {
    const id = destino.slice('projeto:'.length);
    return idioma === 'en' ? `/en/projects/${id}/` : `/projetos/${id}/`;
  }
  return (idioma === 'en' ? '/en/' : '/') + destino;
};

// A mesma página no outro idioma (o botão PT / EN do menu)
export const outroIdioma = (url: URL): string => {
  const p = url.pathname;
  const caso = p.match(/^\/(?:en\/projects|projetos)\/([^/]+)\/?$/);
  if (idiomaDe(url) === 'en') return caso ? `/projetos/${caso[1]}/` : '/';
  return caso ? `/en/projects/${caso[1]}/` : '/en/';
};

// "A, B e C" / "A, B and C"
const lista = (itens: readonly string[], e: string) =>
  itens.length > 1 ? `${itens.slice(0, -1).join(', ')} ${e} ${itens[itens.length - 1]}` : (itens[0] ?? '');

export const textos = {
  pt: {
    htmlLang: 'pt-BR',
    ogLocale: 'pt_BR',
    titulo: 'Gabriel Navarro Germano | Análise de Dados',
    descricao: 'Gabriel Navarro Germano, estudante de Engenharia de Software em Maringá (PR), procura estágio ou vaga júnior em análise de dados e BI. Projetos em Excel e Power BI.',
    nav: {
      menu: 'Menu',
      contato: 'Contato',
      fechar: 'Fechar',
      paginas: 'Páginas',
      idiomaGrupo: 'Idioma',
      links: [
        { id: 'apresentacao', label: 'Sobre mim' },
        { id: 'projetos', label: 'Projetos' },
        { id: 'estudos', label: 'Em andamento' },
        { id: 'contato', label: 'Contato' },
      ],
    },
    capa: {
      nomeSr: 'Gabriel Navarro Germano, Análise de Dados & BI',
      foto: 'Foto de Gabriel Navarro Germano',
      negocio: 'negócio',
      negocioTexto: 'Entendo o que precisa ser decidido antes de abrir o Power BI.',
      contato: 'Entre em contato',
      curriculo: 'Currículo',
      curriculoRotulo: 'Baixar currículo',
      dados: 'Dados',
      dadosTexto: 'Excel e Power BI para organizar planilhas e montar painéis.',
      funcao: 'Análise de dados e BI, em Maringá (PR)',
      papel: 'Análise de dados e BI.',
      status: 'Procurando estágio ou vaga júnior',
      verProjetos: 'Ver projetos',
      local: 'Maringá (PR)',
      resumo: 'Estudante de Engenharia de Software e estagiário de TI. Procuro estágio ou vaga júnior.',
      // As ferramentas por etapa do trabalho, sem barras de porcentagem. "Estudando" é o que ainda não domino
      ferramentas: 'Ferramentas por etapa',
      etapas: [
        ['Coleta', 'Microsoft 365'],
        ['Tratamento', 'Excel, Power Query'],
        ['Painéis', 'Power BI'],
        ['Automação', 'Power Automate'],
        ['Estudando', 'SQL, DAX'],
      ],
      email: 'E-mail',
      redes: 'Redes',    },
    prazer: {
      titulo: 'Sobre mim',
      // As três frases que passam pelo campo de pontos (lib/pontos.ts)
      falas: [
        'Busco explicar o que acontece na empresa por meio dos dados, modelados com as regras do negócio, para apoiar decisões.',
        'Extraio, limpo e junto tudo numa base só. É a etapa que quero aprofundar, com engenharia de dados.',
        'No fim, viram painéis que os gestores conseguem filtrar sozinhos para tomar decisões.',
      ],
      desenho: 'Células de planilha quebradas que passam por uma pipeline, são limpas, juntam-se numa base e formam um gráfico ilustrativo por semana',
      desenhoPipeline: 'Células de planilha quebradas, de quatro fontes, que são limpas, juntam-se e se encaixam numa base única',
      desenhoGrafico: 'Gráfico ilustrativo de registros por semana',
      rotulo: 'semana {s}: {n} registros', // {s} = a semana, {n} = quantos registros
      // As etapas escritas ao lado da pipeline, no computador e no celular
      etapasFluxo: ['extrair', 'limpar', 'juntar', 'base única', 'com erro'],
      experiencia: 'Experiência',
      atual: 'Atual',
      cargo: 'Estagiário de TI',
      empresa: "Hebe's Life Science, indústria farmacêutica. Atendo chamados e cuido dos acessos ao Microsoft 365. Com esses dados, montei o painel de licenças, segurança e custos da TI.",
      ferramentas: 'Ferramentas',
      formacao: 'Formação',
      curso: 'Engenharia de Software',
      semestreCurto: (s: number, t: number) => `UniCesumar, ${s}º de ${t} semestres`,
    },
    projetos: {
      antes: 'Antes',
      depois: 'Depois',
      ler: 'Ler estudo de caso',
      abrir: (titulo: string) => `Abrir o estudo de caso: ${titulo}`,
      // As páginas do painel mostradas no print (cover e coverHover do projeto)
      abas: ['Licenças', 'Segurança'],
      // A animação dos quadrados (Contas.astro): um quadrado por conta da simulação
      contas: {
        descricao: 'Contas fictícias apagadas, consultadas uma a uma, que depois se organizam por setor e licença. Uma delas está sem setor.',
        nota: 'Cada célula é uma conta. Dados fictícios.',
        depois: 'As mesmas contas numa base só, contadas uma única vez e separadas por setor e por licença.',
        erroTitulo: 'O erro aparece',
        erro: 'Uma conta sem setor sumiria no meio da planilha. No painel, ela é apontada para ser corrigida.',
        semSetor: 'Sem setor',
        setores: {} as Record<string, string>, // os nomes já vêm em português da simulação
      },
      // "Estágio de TI · Hebe's Life Science" + "Extração e Tratamento" + ferramentas, numa frase só
      ficha: (contexto: string | undefined, etapa: string, ferramentas: readonly string[]) =>
        `Feito no ${contexto ? contexto.split(' · ')[0].replace(/^E/, 'e') : 'estágio'}: ${etapa.toLowerCase()} com ${lista(ferramentas, 'e')}.`,
    },
    estudos: {
      titulo: 'Em andamento',
      quando: 'Dezembro de 2026',
      // O primeiro passo é o maior; o último é o próximo
      passos: [
        {
          frase: 'Já uso Power Query, Power BI e Power Automate no trabalho.',
          texto: "Na Hebe's, a base do Microsoft 365 tem uma linha por conta, e cada licença entra no custo do setor de quem usa.",
        },
        {
          frase: 'Estou estudando SQL e DAX.',
          texto: 'SQL para juntar e limpar dados de fontes diferentes. DAX para comparar meses e setores no painel.',
        },
        {
          frase: 'Depois, engenharia de dados, com Python e PostgreSQL.',
          texto: 'Quero montar pipelines e bancos para os dados chegarem prontos, sem exportar planilha.',
        },
      ],
    },
    contato: {
      titulo: 'Fale comigo',
      frase: 'Procuro estágio ou vaga júnior em análise de dados e BI. Moro em Maringá (PR) e topo remoto ou híbrido.',
      copiar: 'Clique no e-mail para copiar',
      copiarRotulo: 'Copiar o e-mail',
      copiado: 'E-mail copiado',
      erro: 'Não deu para copiar. Selecione o e-mail e copie.',
      curriculo: 'Currículo em PDF',
    },
    rodape: { topo: 'Voltar ao topo', email: 'E-mail' },
    caso: {
      voltar: 'Voltar aos projetos',
      verDashboard: 'Ver dashboard',
      codigo: 'Código',
      simulacao: 'Pode clicar: é uma simulação do painel, com dados fictícios.',
      avisoRelatorio: '',
      gostou: 'Tem uma vaga em análise de dados?',
      conversar: 'Fale comigo',
    },
  },
  en: {
    htmlLang: 'en',
    ogLocale: 'en_US',
    titulo: 'Gabriel Navarro Germano | Data Analysis',
    descricao: 'Gabriel Navarro Germano, Software Engineering student in Maringá, Brazil, looking for an internship or junior role in data analysis and BI. Projects in Excel and Power BI.',
    nav: {
      menu: 'Menu',
      contato: 'Contact',
      fechar: 'Close',
      paginas: 'Pages',
      idiomaGrupo: 'Language',
      links: [
        { id: 'apresentacao', label: 'About' },
        { id: 'projetos', label: 'Projects' },
        { id: 'estudos', label: 'In progress' },
        { id: 'contato', label: 'Contact' },
      ],
    },
    capa: {
      nomeSr: 'Gabriel Navarro Germano, Data Analysis & BI',
      foto: 'Photo of Gabriel Navarro Germano',
      negocio: 'business',
      negocioTexto: 'I work out what needs to be decided before opening Power BI.',
      contato: 'Get in touch',
      curriculo: 'Résumé',
      curriculoRotulo: 'Download résumé',
      dados: 'Data',
      dadosTexto: 'Excel and Power BI to organize spreadsheets and build dashboards.',
      funcao: 'Data analysis and BI, in Maringá, Brazil',
      papel: 'Data analysis and BI.',
      status: 'Looking for an internship or junior role',
      verProjetos: 'See projects',
      local: 'Maringá, Brazil',
      resumo: "Software Engineering student and IT intern. I'm looking for an internship or junior role.",
      ferramentas: 'Tools by stage',
      etapas: [
        ['Collection', 'Microsoft 365'],
        ['Preparation', 'Excel, Power Query'],
        ['Dashboards', 'Power BI'],
        ['Automation', 'Power Automate'],
        ['Studying', 'SQL, DAX'],
      ],
      email: 'Email',
      redes: 'Social links',    },
    prazer: {
      titulo: 'About me',
      // As três frases que passam pelo campo de pontos (lib/pontos.ts)
      falas: [
        'I aim to explain what is happening in the company through data, modeled with the business rules, to support decisions.',
        'I extract, clean and bring it all into a single base. This is the stage I want to go deeper into, with data engineering.',
        'In the end, it becomes dashboards that managers can filter on their own to make decisions.',
      ],
      desenho: 'Broken spreadsheet cells that go through a pipeline, get cleaned, join into a single base and form an illustrative chart by week',
      desenhoPipeline: 'Broken spreadsheet cells from four sources that get cleaned, join and settle into a single base',
      desenhoGrafico: 'Illustrative chart of records by week',
      rotulo: 'week {s}: {n} records', // {s} = a semana, {n} = quantos registros
      etapasFluxo: ['extract', 'clean', 'join', 'single base', 'with errors'],
      experiencia: 'Experience',
      atual: 'Current',
      cargo: 'IT Intern',
      empresa: "Hebe's Life Science, pharmaceutical industry. I handle support tickets and manage Microsoft 365 access. With that data, I built the IT team's licenses, security and costs dashboard.",
      ferramentas: 'Tools',
      formacao: 'Education',
      curso: 'Software Engineering',
      semestreCurto: (s: number, t: number) => `UniCesumar, semester ${s} of ${t}`,
    },
    projetos: {
      antes: 'Before',
      depois: 'After',
      ler: 'Read the case study',
      abrir: (titulo: string) => `Open the case study: ${titulo}`,
      abas: ['Licenses', 'Security'],
      contas: {
        descricao: 'Unlit fictional accounts, looked up one by one, that then get organized by department and license. One of them has no department.',
        nota: 'Each cell is one account. Fictional data.',
        depois: 'The same accounts in a single base, counted only once and split by department and license.',
        erroTitulo: 'The error shows up',
        erro: 'An account with no department would get lost in the spreadsheet. The dashboard flags it so it can be fixed.',
        semSetor: 'Unassigned',
        setores: {
          Vendas: 'Sales', Operações: 'Operations', Atendimento: 'Support', Qualidade: 'Quality', Financeiro: 'Finance',
          Marketing: 'Marketing', Jurídico: 'Legal', TI: 'IT', Pessoas: 'People', Compras: 'Purchasing',
          Expedição: 'Shipping', Diretoria: 'Board',
        } as Record<string, string>,
      },
      ficha: (contexto: string | undefined, etapa: string, ferramentas: readonly string[]) =>
        `Built during my ${contexto ? contexto.split(' · ')[0] : 'internship'}: ${etapa.toLowerCase()} with ${lista(ferramentas, 'and')}.`,
    },
    estudos: {
      titulo: 'In progress',
      quando: 'December 2026',
      passos: [
        {
          frase: 'I already use Power Query, Power BI and Power Automate at work.',
          texto: "At Hebe's, the Microsoft 365 base has one row per account, and each license is charged to its user's department.",
        },
        {
          frase: "I'm studying SQL and DAX.",
          texto: 'SQL to bring together and clean data from different sources. DAX to compare months and departments in the dashboard.',
        },
        {
          frase: 'Next, data engineering, with Python and PostgreSQL.',
          texto: 'I want to build pipelines and databases so data arrives ready, with no spreadsheet exports.',
        },
      ],
    },
    contato: {
      titulo: 'Get in touch',
      frase: "I'm looking for an internship or junior role in data analysis and BI. I live in Maringá, Brazil, and I'm open to remote or hybrid work.",
      copiar: 'Click the email to copy it',
      copiarRotulo: 'Copy the email address',
      copiado: 'Email copied',
      erro: "Couldn't copy. Select the email and copy it.",
      curriculo: 'Résumé (PDF)',
    },
    rodape: { topo: 'Back to top', email: 'Email' },
    caso: {
      voltar: 'Back to projects',
      verDashboard: 'View dashboard',
      codigo: 'Code',
      simulacao: 'Go ahead and click: it is a simulation of the dashboard, with fictional data.',
      avisoRelatorio: 'The report stays in Portuguese, the language it was delivered in.',
      gostou: 'Hiring for a data analysis role?',
      conversar: 'Contact me',
    },
  },
} as const;

export const textosDe = (url: URL) => textos[idiomaDe(url)];
