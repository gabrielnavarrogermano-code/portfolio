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
        { id: 'apresentacao', label: 'Apresentação' },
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
      ola: 'Olá, eu sou o Gabriel.',
      papel: 'Análise de dados e BI.',
      status: 'Procurando estágio ou vaga júnior',
      verProjetos: 'Ver projetos',
      local: 'Maringá (PR)',
      resumo: 'Estudante de Engenharia de Software e estagiário de TI. Entendo o que precisa ser decidido antes de abrir o Power BI.',
      redes: 'Redes',    },
    prazer: {
      titulo: 'Sobre mim',
      origem: 'Origem',
      origemTexto: 'O que me motivou foi entender como <b>organizar</b> dados que chegam de formas diferentes e transformá-los em <b>métricas acionáveis</b>, que os gestores consigam usar para tomar decisões.',
      descoberta: 'Descoberta',
      descobertaTexto: 'Na faculdade de <b>Engenharia de Software</b>, vi que perguntas que eu ouvia em casa, como qual loja rende mais ou em que mês o restaurante enche, podiam ser respondidas com <b>análise de dados</b>.',
      agora: 'Agora',
      agoraTexto: 'No estágio de TI, montei meu primeiro painel no Power BI e vi que quem não é da área técnica só usa o painel quando consegue filtrar sozinho.',
      experiencia: 'Experiência',
      atual: 'Atual',
      cargo: 'Estagiário de TI',
      empresa: "Hebe's Life Science, indústria farmacêutica. Atendo chamados e cuido dos acessos ao Microsoft 365. Com esses dados, montei o painel de licenças, segurança e custos da TI.",
      ferramentas: 'Ferramentas',
      formacao: 'Formação',
      curso: 'Engenharia de Software',
      semestres: (s: number, t: number) => `${s}º de ${t} semestres`,
      semestreCurto: (s: number, t: number) => `UniCesumar, ${s}º de ${t}`,
    },
    projetos: {
      antes: 'Antes',
      depois: 'Depois',
      ler: 'Ler estudo de caso',
      abrir: (titulo: string) => `Abrir o estudo de caso: ${titulo}`,
      dica: 'Passe o mouse para ver a página de segurança',
      // "Estágio de TI · Hebe's Life Science" + "Extração e Tratamento" + ferramentas, numa frase só
      ficha: (contexto: string | undefined, etapa: string, ferramentas: readonly string[]) =>
        `Feito no ${contexto ? contexto.split(' · ')[0].replace(/^E/, 'e') : 'estágio'}: ${etapa.toLowerCase()} com ${lista(ferramentas, 'e')}.`,
    },
    estudos: {
      titulo: 'Em andamento',
      sub: 'Os conceitos que estou desenvolvendo, as ferramentas de cada um e onde já aplico, em dezembro de 2026.',
      agora: 'Desenvolvendo agora',
      proximo: 'Próximo passo',
      onde: { hebes: "Na Hebe's", geral: 'No negócio' },
      regra: 'Regra',
      ferramentas: 'Ferramentas',
      agoraItens: [
        {
          titulo: 'Extração e preparo',
          texto: 'Juntar e limpar dados que chegam de fontes diferentes antes de analisar.',
          ferramentas: ['SQL', 'Power Query', 'Excel'],
          onde: 'hebes',
          negocio: 'A base do Microsoft 365 extraída e tratada no Excel, com uma linha por conta.',
          regra: 'os preços das licenças ficam numa aba própria: reajustar é trocar uma célula.',
        },
        {
          titulo: 'Modelagem e métricas',
          texto: 'Organizar as tabelas e criar indicadores que comparam períodos e setores.',
          ferramentas: ['DAX', 'Power BI'],
          onde: 'hebes',
          negocio: 'Custo das licenças deste mês contra o anterior, separado por setor.',
          regra: 'cada licença entra na conta do setor de quem usa.',
        },
        {
          titulo: 'Comunicação com dados',
          texto: 'Montar o painel para quem decide ler primeiro o que importa.',
          ferramentas: ['Power BI'],
          onde: 'hebes',
          negocio: 'O painel abre pelo que a gestão decide: quanto a TI gasta e onde dá para cortar.',
          regra: 'o detalhe técnico fica numa página separada, para quem precisa.',
        },
      ],
      proximoItens: [
        {
          titulo: 'Engenharia de dados',
          texto: 'Montar pipelines e bancos para os dados chegarem prontos, sem exportar planilha.',
          ferramentas: ['SQL', 'Python', 'PostgreSQL'],
          onde: 'geral',
          negocio: 'Um pipeline que puxa as vendas todo dia e entrega a tabela pronta para o painel.',
          regra: 'o dado chega tratado; o painel só lê.',
        },
      ],
    },
    contato: {
      titulo: 'Fale comigo',
      frase: 'Procuro estágio ou vaga júnior em análise de dados e BI. Moro em Maringá (PR) e topo remoto ou híbrido.',
      copiarRotulo: 'Copiar o e-mail',
      copiado: 'E-mail copiado',
      erro: 'Não deu para copiar. Selecione o e-mail e copie.',
      curriculo: 'Currículo em PDF',
    },
    rodape: { topo: 'Voltar ao topo', email: 'E-mail' },
    caso: {
      voltar: 'Voltar aos projetos',
      leitura: (m: number) => `${m} min de leitura`,
      ferramentas: 'Ferramentas',
      onde: 'Onde',
      entrega: 'Entrega',
      verDashboard: 'Ver dashboard',
      codigo: 'Código',
      simulacao: 'Simulação interativa, com dados fictícios',
      avisoRelatorio: '',
      nesteEstudo: 'Neste estudo',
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
      ola: "Hi, I'm Gabriel.",
      papel: 'Data analysis and BI.',
      status: 'Looking for an internship or junior role',
      verProjetos: 'See projects',
      local: 'Maringá, Brazil',
      resumo: 'Software Engineering student and IT intern. I work out what needs to be decided before opening Power BI.',
      redes: 'Social links',    },
    prazer: {
      titulo: 'About me',
      origem: 'Roots',
      origemTexto: 'What drew me in was figuring out how to <b>organize</b> data that comes in different shapes and turn it into <b>actionable metrics</b> that managers can use to make decisions.',
      descoberta: 'Discovery',
      descobertaTexto: 'In my <b>Software Engineering</b> degree, I saw that questions I heard at home, like which store earns the most or which month fills the restaurant, could be answered with <b>data analysis</b>.',
      agora: 'Now',
      agoraTexto: "In my IT internship, I built my first Power BI dashboard and saw that people outside tech only use it when they can filter it on their own.",
      experiencia: 'Experience',
      atual: 'Current',
      cargo: 'IT Intern',
      empresa: "Hebe's Life Science, pharmaceutical industry. I handle support tickets and manage Microsoft 365 access. With that data, I built the IT team's licenses, security and costs dashboard.",
      ferramentas: 'Tools',
      formacao: 'Education',
      curso: 'Software Engineering',
      semestres: (s: number, t: number) => `Semester ${s} of ${t}`,
      semestreCurto: (s: number, t: number) => `UniCesumar, semester ${s} of ${t}`,
    },
    projetos: {
      antes: 'Before',
      depois: 'After',
      ler: 'Read the case study',
      abrir: (titulo: string) => `Open the case study: ${titulo}`,
      dica: 'Hover to see the security page',
      ficha: (contexto: string | undefined, etapa: string, ferramentas: readonly string[]) =>
        `Built during my ${contexto ? contexto.split(' · ')[0] : 'internship'}: ${etapa.toLowerCase()} with ${lista(ferramentas, 'and')}.`,
    },
    estudos: {
      titulo: 'In progress',
      sub: "The concepts I'm developing, the tools for each one and where I already apply them, as of December 2026.",
      agora: 'Developing now',
      proximo: 'Next step',
      onde: { hebes: "At Hebe's", geral: 'In business' },
      regra: 'Rule',
      ferramentas: 'Tools',
      agoraItens: [
        {
          titulo: 'Extraction and preparation',
          texto: 'Bringing together and cleaning data that arrives from different sources before analyzing it.',
          ferramentas: ['SQL', 'Power Query', 'Excel'],
          onde: 'hebes',
          negocio: 'The Microsoft 365 base extracted and cleaned in Excel, one row per account.',
          regra: 'license prices live on their own tab: a price change is one cell.',
        },
        {
          titulo: 'Modeling and metrics',
          texto: 'Organizing the tables and building indicators that compare periods and departments.',
          ferramentas: ['DAX', 'Power BI'],
          onde: 'hebes',
          negocio: "This month's license cost against last month's, broken down by department.",
          regra: "each license is charged to its user's department.",
        },
        {
          titulo: 'Communicating with data',
          texto: 'Building the dashboard so decision-makers read what matters first.',
          ferramentas: ['Power BI'],
          onde: 'hebes',
          negocio: 'The dashboard opens with what management decides: what IT spends and where to cut.',
          regra: 'technical detail lives on a separate page, for whoever needs it.',
        },
      ],
      proximoItens: [
        {
          titulo: 'Data engineering',
          texto: 'Building pipelines and databases so data arrives ready, with no spreadsheet exports.',
          ferramentas: ['SQL', 'Python', 'PostgreSQL'],
          onde: 'geral',
          negocio: 'A pipeline that pulls sales every day and delivers the table ready for the dashboard.',
          regra: 'data arrives clean; the dashboard only reads.',
        },
      ],
    },
    contato: {
      titulo: 'Get in touch',
      frase: "I'm looking for an internship or junior role in data analysis and BI. I live in Maringá, Brazil, and I'm open to remote or hybrid work.",
      copiarRotulo: 'Copy the email address',
      copiado: 'Email copied',
      erro: "Couldn't copy. Select the email and copy it.",
      curriculo: 'Résumé (PDF)',
    },
    rodape: { topo: 'Back to top', email: 'Email' },
    caso: {
      voltar: 'Back to projects',
      leitura: (m: number) => `${m} min read`,
      ferramentas: 'Tools',
      onde: 'Where',
      entrega: 'Deliverable',
      verDashboard: 'View dashboard',
      codigo: 'Code',
      simulacao: 'Interactive simulation, with fictional data',
      avisoRelatorio: 'The report stays in Portuguese, the language it was delivered in.',
      nesteEstudo: 'In this study',
      gostou: 'Hiring for a data analysis role?',
      conversar: 'Contact me',
    },
  },
} as const;

export const textosDe = (url: URL) => textos[idiomaDe(url)];
