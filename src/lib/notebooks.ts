// Dados fictícios da planilha usuarios_office365 e o cálculo do painel (Licenças, Custos, Equipamentos, Segurança
// e Evolução). As regras são as do painel real: conta ativa contada por e-mail, equipamento por nome do PC, antivírus
// de 3 anos entrando no custo anual pelo valor cheio, AnyDesk por licença e o valor de cada modelo vindo da aba Custos.
// Nomes, setores, modelos, preços e quantidades são inventados.
// O mesmo cálculo roda no servidor (estado inicial, sem JS) e no navegador (animação e filtros).

// ---------- Preços fictícios e redondos (R$ por ano; o antivírus é por equipamento, num contrato de 3 anos) ----------
// Não são os preços pagos pela empresa: a simulação não pode dar pista de valores reais
export const PRECO = { Standard: 800, Basic: 300, Adobe: 1200, AnyDesk: 900 } as const;
export const AV_PRECO = 250;
// Simulação do preço do antivírus, na aba Custos
export const AV_SIMULACAO = Array.from({ length: 9 }, (_, i) => 150 + i * 50);

// ---------- Setores fictícios (contas por setor na planilha completa). "Sem setor" fica sempre por último ----------
// Uma empresa menor e com outros setores que a real: nenhuma contagem pode lembrar os números verdadeiros
export const SEM_SETOR = '⚠ Sem setor';
const SETORES: [string, number][] = [
  ['Vendas', 11],
  ['Operações', 9],
  ['Atendimento', 7],
  ['Qualidade', 6],
  ['Financeiro', 6],
  ['Marketing', 5],
  ['Jurídico', 4],
  ['TI', 4],
  ['Pessoas', 4],
  ['Compras', 3],
  ['Expedição', 3],
  ['Diretoria', 2],
  [SEM_SETOR, 1],
];
export const SETOR_NOMES = SETORES.map(([s]) => s);

// ---------- Tipos ----------
export type Tipo = 'Usuário' | 'Conta administradora' | 'Dispositivo compartilhado';
export type Win = 'Windows 11 PRO' | 'Windows 11 HOME' | 'Windows 10 PRO';
export const WINDOWS: Win[] = ['Windows 10 PRO', 'Windows 11 HOME', 'Windows 11 PRO'];
export const MOTIVOS = [
  ['particular', 'Computador particular'],
  ['naoTem', 'Não tem notebook próprio'],
  ['nenhum', 'Sem motivo informado'],
] as const;
export type Motivo = (typeof MOTIVOS)[number][0];

// ---------- Modelos de equipamento (aba Custos da planilha). valor null = modelo ainda sem preço na aba ----------
// Modelos genéricos e preços redondos, inventados; ram null = memória não informada
export type Modelo = { nome: string; tipo: 'Notebook' | 'Desktop'; ram: number | null; valor: number | null };
export const MODELOS: Modelo[] = [
  { nome: 'Pro 14 i7 · 16GB · 512GB', tipo: 'Notebook', ram: 16, valor: 6200 },
  { nome: 'Pro 14 i5 · 16GB · 512GB', tipo: 'Notebook', ram: 16, valor: 5400 },
  { nome: 'Lite 15 i5 · 8GB · 256GB', tipo: 'Notebook', ram: 8, valor: 3800 },
  { nome: 'Lite 15 i3 · 8GB · 256GB', tipo: 'Notebook', ram: 8, valor: null },
  { nome: 'Air 13 Ultra 5 · 16GB · 512GB', tipo: 'Notebook', ram: 16, valor: 7100 },
  { nome: 'Office 15 Ryzen 5 · 8GB · 256GB', tipo: 'Notebook', ram: 8, valor: null },
  { nome: 'Station 16 i7 · 32GB · 1TB', tipo: 'Notebook', ram: 32, valor: 11500 },
  { nome: 'Mini i5 · 8GB · 256GB', tipo: 'Desktop', ram: 8, valor: 3200 },
  { nome: 'Torre i5 · 16GB · 512GB', tipo: 'Desktop', ram: 16, valor: null },
  { nome: 'Classic 14 i5 · HD 500GB', tipo: 'Notebook', ram: null, valor: null },
];
const [PRO7, PRO5, LITE5, LITE3, AIR, OFFICE, STATION, MINI, TORRE, CLASSIC] = MODELOS.map((_, i) => i);
export const RAMS = [8, 16, 32, null] as const;

// Uma linha da planilha. n = ordem de chegada dos colaboradores novos (-1 = já estava na planilha)
export type Rec = {
  nome: string;
  email: string;
  setor: string;
  funcao: string;
  tipo: Tipo;
  lic: 'Standard' | 'Basic';
  adobe: boolean;
  anydesk: boolean;
  pc: string; // '' = sem equipamento da empresa
  modelo: number; // índice em MODELOS (-1 = sem equipamento)
  win: Win | null;
  laps: boolean;
  av: boolean;
  selo: string;
  motivo: Motivo | null; // só para quem não tem equipamento
  n: number;
};

// ---------- Linhas de exemplo (as que aparecem na planilha) ----------
type Ex = Omit<Rec, 'email' | 'n' | 'motivo' | 'win' | 'selo' | 'anydesk' | 'modelo'> & { win?: Win; motivo?: Motivo; selo?: string };
const ex = (e: Ex, n = -1): Rec => ({
  ...e,
  anydesk: false,
  modelo: -1,
  email: emailDe(e.nome),
  win: e.pc ? (e.win ?? 'Windows 11 PRO') : null,
  motivo: e.pc ? null : (e.motivo ?? 'nenhum'),
  selo: e.pc ? (e.selo ?? `PAT-${e.pc.slice(-3)}`) : '',
  n,
});

function emailDe(nome: string) {
  const [p, ...r] = nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(' ');
  return `${p}.${r.at(-1) ?? 'conta'}@empresa.com.br`;
}

const U = 'Usuário' as const;
export const exemplos: Rec[] = [
  ex({ nome: 'Ana Souza', setor: 'Financeiro', funcao: 'Analista financeira', tipo: U, lic: 'Standard', adobe: false, pc: 'NTB-101', laps: true, av: true }),
  ex({ nome: 'Bruno Lima', setor: 'Vendas', funcao: 'Representante', tipo: U, lic: 'Standard', adobe: false, pc: '', laps: false, av: false, motivo: 'particular' }),
  ex({ nome: 'Carla Mendes', setor: 'Marketing', funcao: 'Designer', tipo: U, lic: 'Standard', adobe: true, pc: 'NTB-103', win: 'Windows 11 HOME', laps: false, av: true }),
  ex({ nome: 'Diego Rocha', setor: 'Operações', funcao: 'Supervisor', tipo: U, lic: 'Basic', adobe: false, pc: 'NTB-104', laps: true, av: false }),
];
export const chegando: Rec[] = [
  ex({ nome: 'Patrícia Gomes', setor: 'Jurídico', funcao: 'Advogada', tipo: U, lic: 'Standard', adobe: true, pc: 'NTB-111', laps: true, av: true }, 0),
  ex({ nome: 'Rafael Moreira', setor: 'Vendas', funcao: 'Vendedor', tipo: U, lic: 'Standard', adobe: false, pc: 'NTB-112', laps: false, av: true }, 1),
  ex({ nome: 'Sofia Cardoso', setor: 'Expedição', funcao: 'Assistente de expedição', tipo: U, lic: 'Basic', adobe: false, pc: '', laps: false, av: false, motivo: 'naoTem' }, 2),
];

// ---------- O resto da planilha: gerador fixo (o resultado é sempre o mesmo) ----------
const PRIMEIROS = ['Alice', 'Arthur', 'Beatriz', 'Caio', 'Camila', 'Daniel', 'Débora', 'Eduardo', 'Fernanda', 'Felipe', 'Gabriela', 'Gustavo', 'Helena', 'Henrique', 'Isabela', 'João', 'Júlia', 'Leonardo', 'Larissa', 'Marcelo', 'Marina', 'Mateus', 'Natália', 'Nicolas', 'Paula', 'Pedro', 'Renata', 'Rodrigo', 'Sabrina', 'Thiago', 'Vanessa', 'Vinícius'];
const SOBRENOMES = ['Alves', 'Araújo', 'Batista', 'Campos', 'Cardoso', 'Castro', 'Costa', 'Dias', 'Farias', 'Fernandes', 'Lopes', 'Machado', 'Nunes', 'Oliveira', 'Pereira', 'Ribeiro', 'Santos', 'Silva', 'Vieira', 'Xavier'];

function montar(): Rec[] {
  let semente = 11;
  const r = () => ((semente = (semente * 16807) % 2147483647) - 1) / 2147483646;
  const recs = [...exemplos, ...chegando];
  let k = 0;
  let pcN = 200;
  for (const [setor, total] of SETORES) {
    for (let i = recs.filter((x) => x.setor === setor).length; i < total; i++) {
      const nome = `${PRIMEIROS[(k * 7) % PRIMEIROS.length]} ${SOBRENOMES[(k * 3 + Math.floor(k / PRIMEIROS.length)) % SOBRENOMES.length]}`;
      k++;
      // Contas não pessoais: uma administradora no TI e um dispositivo compartilhado no Atendimento
      const tipo: Tipo =
        setor === 'TI' && i === 1 ? 'Conta administradora'
        : setor === 'Atendimento' && i === 0 ? 'Dispositivo compartilhado'
        : U;
      const temPc = tipo === 'Dispositivo compartilhado' || (tipo === U && r() < (setor === 'Diretoria' ? 0.5 : 0.88));
      const wr = r();
      const win: Win = wr < 0.9 ? 'Windows 11 PRO' : wr < 0.97 ? 'Windows 11 HOME' : 'Windows 10 PRO';
      const pro = win !== 'Windows 11 HOME';
      const m = r();
      const pc = temPc ? `NTB-${pcN++}` : '';
      recs.push({
        nome: tipo === U ? nome : tipo === 'Conta administradora' ? 'Administrador' : `Estação ${setor}`,
        email: tipo === U ? emailDe(nome) : tipo === 'Conta administradora' ? 'admin.ti@empresa.com.br' : `estacao.${setor.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}@empresa.com.br`,
        setor,
        funcao: tipo === U ? '' : tipo,
        tipo,
        lic: tipo === 'Dispositivo compartilhado' ? 'Basic' : r() < 0.62 ? 'Standard' : 'Basic',
        adobe: setor === 'Marketing' ? r() < 0.6 : setor === 'Jurídico' ? r() < 0.5 : false,
        anydesk: false,
        pc,
        modelo: -1,
        win: temPc ? win : null,
        laps: temPc && (pro ? r() < 0.93 : r() < 0.3),
        av: temPc && r() < 0.9,
        selo: temPc ? `PAT-${pc.slice(-3)}` : '',
        motivo: temPc ? null : m < 0.35 ? 'particular' : m < 0.85 ? 'naoTem' : 'nenhum',
        n: -1,
      });
    }
  }
  equipar(recs);
  return recs;
}

// AnyDesk e modelo de cada equipamento, com um sorteio separado (para não mudar o resto da planilha).
// O AnyDesk fica com o TI (a conta administradora e uma pessoa); Windows 10 é sempre o modelo antigo e
// Windows HOME, um modelo de entrada
function equipar(recs: Rec[]) {
  let semente = 29;
  const r = () => ((semente = (semente * 16807) % 2147483647) - 1) / 2147483646;
  const sorteio = (pesos: [number, number][]) => {
    let v = r() * pesos.reduce((s, [, p]) => s + p, 0);
    for (const [m, p] of pesos) if ((v -= p) < 0) return m;
    return pesos.at(-1)![0];
  };
  let anydeskTi = 0;
  for (const x of recs) {
    x.anydesk = x.setor === 'TI' && (x.tipo === 'Conta administradora' || (x.tipo === U && anydeskTi++ === 0));
    if (!x.pc) continue;
    x.modelo =
      x.win === 'Windows 10 PRO' ? CLASSIC
      : x.win === 'Windows 11 HOME' ? sorteio([[LITE3, 2], [OFFICE, 2], [LITE5, 1]])
      : x.tipo === 'Dispositivo compartilhado' ? sorteio([[MINI, 2], [TORRE, 1]])
      : x.setor === 'Diretoria' ? AIR
      : x.setor === 'TI' || x.setor === 'Marketing' ? sorteio([[STATION, 1], [PRO7, 2]])
      : x.setor === 'Operações' || x.setor === 'Expedição' ? sorteio([[LITE5, 3], [MINI, 2], [LITE3, 1], [TORRE, 1]])
      : sorteio([[PRO5, 5], [LITE5, 3], [PRO7, 2], [LITE3, 1], [OFFICE, 1]]);
  }
}
export const registros = montar();

// Equipamentos em estoque (aba Equipamentos): estão na planilha, mas sem usuário
export const EM_ESTOQUE = 'Em estoque';
export type Equip = { pc: string; nome: string; setor: string; modelo: number; estoque: boolean };
export const estoque: Equip[] = [
  { pc: 'NTB-090', modelo: PRO5 },
  { pc: 'NTB-091', modelo: LITE5 },
  { pc: 'NTB-092', modelo: MINI },
  { pc: 'NTB-093', modelo: LITE3 },
  { pc: 'NTB-094', modelo: TORRE },
].map((e) => ({ ...e, nome: '—', setor: EM_ESTOQUE, estoque: true }));

// O parque: um equipamento por nome do PC (o em uso, da planilha de hoje) mais o estoque
export function parque(base: Rec[]): Equip[] {
  const vistos = new Set<string>();
  return [
    ...base
      .filter((x) => x.pc && !vistos.has(x.pc) && vistos.add(x.pc))
      .map((x) => ({ pc: x.pc, nome: x.nome, setor: x.setor, modelo: x.modelo, estoque: false })),
    ...estoque,
  ];
}

// Ordem fixa dos setores nos gráficos (pela planilha completa), para as barras não pularem durante a animação.
// Setor com mais contas primeiro; "Sem setor" por último
export const ordemSetores = [...SETOR_NOMES].sort((a, b) =>
  a === SEM_SETOR ? 1 : b === SEM_SETOR ? -1 : registros.filter((x) => x.setor === b).length - registros.filter((x) => x.setor === a).length,
);

// ---------- Filtros ----------
// Setor vale em todas as abas; os demais, só na aba deles (como no painel real)
export type Sel = { setor: string; lic: string[]; tipo: string[]; win: string[]; falta: string[]; av: string; eqTipo: string[]; eqValor: string[]; eqSit: string[] };
export const SEL_VAZIA: Sel = { setor: '', lic: [], tipo: [], win: [], falta: [], av: '', eqTipo: [], eqValor: [], eqSit: [] };

export const FILTRO_LIC = [
  ['Standard', 'Microsoft 365 Standard'],
  ['Basic', 'Microsoft 365 Basic'],
  ['Adobe', 'Adobe Acrobat Pro'],
  ['AnyDesk', 'AnyDesk Standard'],
  ['Antivírus', 'Antivírus (Kaspersky)'],
] as const;
export const FILTRO_EQ_TIPO = ['Notebook', 'Desktop'] as const;
export const FILTRO_EQ_VALOR = [
  ['com', 'Com valor'],
  ['sem', 'Sem valor'],
] as const;
export const FILTRO_EQ_SIT = [
  ['uso', 'Em uso'],
  ['estoque', 'Em estoque'],
] as const;
export const FILTRO_TIPO: Tipo[] = ['Usuário', 'Conta administradora', 'Dispositivo compartilhado'];
export const FILTRO_FALTA = [
  ['laps', 'Sem LAPS'],
  ['av', 'Sem antivírus'],
  ['home', 'Windows 11 HOME'],
] as const;

const temLic = (x: Rec, v: string) => (v === 'Adobe' ? x.adobe : v === 'AnyDesk' ? x.anydesk : v === 'Antivírus' ? !!x.pc && x.av : x.lic === v);
const falta = (x: Rec, v: string) => !!x.pc && (v === 'laps' ? !x.laps : v === 'av' ? !x.av : x.win === 'Windows 11 HOME');
// Várias opções no mesmo filtro = linhas com qualquer uma delas
const algum = (vals: string[], teste: (v: string) => boolean) => !vals.length || vals.some(teste);

export const filtrar = {
  lic: (rs: Rec[], s: Sel) => rs.filter((x) => (!s.setor || x.setor === s.setor) && algum(s.lic, (v) => temLic(x, v)) && algum(s.tipo, (v) => x.tipo === v)),
  seg: (rs: Rec[], s: Sel) => rs.filter((x) => (!s.setor || x.setor === s.setor) && algum(s.win, (v) => x.win === v) && algum(s.falta, (v) => falta(x, v))),
  cus: (rs: Rec[], s: Sel) => rs.filter((x) => !s.setor || x.setor === s.setor),
  equ: (es: Equip[], s: Sel) =>
    es.filter((e) => {
      const m = MODELOS[e.modelo];
      return (
        (!s.setor || e.setor === s.setor) &&
        algum(s.eqTipo, (v) => m.tipo === v) &&
        algum(s.eqValor, (v) => (v === 'com') === (m.valor !== null)) &&
        algum(s.eqSit, (v) => (v === 'estoque') === e.estoque)
      );
    }),
};

// Pendências de segurança de um equipamento, separadas por " · "
export const pendencias = (x: Rec) =>
  !x.pc ? '' : [!x.laps && 'Sem LAPS', !x.av && 'Sem antivírus', x.win === 'Windows 11 HOME' && 'Windows HOME'].filter(Boolean).join(' · ');

// ---------- Formatação ----------
const num = (v: number) => Math.round(v).toLocaleString('pt-BR');
export const brl = (v: number) => `R$ ${num(v)}`;
export const brl2 = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const mil = (v: number) => `R$ ${(v / 1000).toFixed(1).replace('.', ',')} Mil`;
const pct = (a: number, b: number) => (b ? (a / b) * 100 : 0);
const pct1 = (a: number, b: number) => `${pct(a, b).toFixed(1).replace('.', ',')}%`;
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

// Contagens sem repetição: conta por e-mail, equipamento por nome do PC
const contas = (rs: Rec[]) => new Set(rs.map((x) => x.email)).size;
const equips = (rs: Rec[]) => new Set(rs.filter((x) => x.pc).map((x) => x.pc)).size;

// Custo anual das licenças de um grupo de linhas. O antivírus é um contrato de 3 anos, mas entra pelo valor cheio,
// como no painel real; o AnyDesk é por licença (uma por conta que usa)
function custoDe(l: Rec[], avPreco = AV_PRECO) {
  const std = contas(l.filter((x) => x.lic === 'Standard')) * PRECO.Standard;
  const basic = contas(l.filter((x) => x.lic === 'Basic')) * PRECO.Basic;
  const adobe = contas(l.filter((x) => x.adobe)) * PRECO.Adobe;
  const anydesk = contas(l.filter((x) => x.anydesk)) * PRECO.AnyDesk;
  const av = equips(l.filter((x) => x.av)) * avPreco;
  return { std, basic, m365: std + basic, adobe, anydesk, av, total: std + basic + adobe + anydesk + av };
}

// ---------- O cálculo do painel ----------
// t = textos e w = larguras/alturas em % de cada elemento, com chaves por aba (lic:, seg:, cus:)
export function calcular(base: Rec[], s: Sel) {
  const t: Record<string, string> = {};
  const w: Record<string, number> = {};
  const porSetor = (rs: Rec[]) => new Map(ordemSetores.map((st) => [st, rs.filter((x) => x.setor === st)]));

  // ===== Licenças: só quantidades =====
  {
    const rs = filtrar.lic(base, s);
    const std = rs.filter((x) => x.lic === 'Standard');
    t['lic:contas'] = String(contas(rs));
    t['lic:contas:sub'] = `${plural(rs.length, 'registro', 'registros')} nos filtros`;
    t['lic:std'] = String(contas(std));
    t['lic:basic'] = String(contas(rs.filter((x) => x.lic === 'Basic')));
    t['lic:adobe'] = String(contas(rs.filter((x) => x.adobe)));
    t['lic:av'] = String(equips(rs.filter((x) => x.av)));

    // Licenças que podem ser revistas: Standard sem equipamento (poderiam ser Basic) e contas não pessoais pagas
    const stdSemEq = std.filter((x) => !x.pc);
    t['lic:rev'] = String(contas(stdSemEq));
    t['lic:np'] = String(contas(rs.filter((x) => x.tipo !== 'Usuário')));
    const maxMot = Math.max(...MOTIVOS.map(([k]) => stdSemEq.filter((x) => x.motivo === k).length), 1);
    for (const [k] of MOTIVOS) {
      const quem = stdSemEq.filter((x) => x.motivo === k);
      t[`lic:mot:${k}`] = String(quem.length);
      w[`lic:mot:${k}`] = pct(quem.length, maxMot);
      t[`lic:mot:${k}:tip`] = quem.length ? quem.map((x) => `${x.nome} (${x.setor})`).join('\n') : 'Ninguém';
    }

    // Licenças por setor: Standard, Basic e Adobe, empilhadas; largura relativa ao setor com mais licenças
    const setores = porSetor(rs);
    const tot = (l: Rec[]) => contas(l.filter((x) => x.lic === 'Standard')) + contas(l.filter((x) => x.lic === 'Basic')) + contas(l.filter((x) => x.adobe));
    const maxS = Math.max(...[...setores.values()].map(tot), 1);
    for (const [st, l] of setores) {
      const v = { std: contas(l.filter((x) => x.lic === 'Standard')), basic: contas(l.filter((x) => x.lic === 'Basic')), adobe: contas(l.filter((x) => x.adobe)) };
      const total = v.std + v.basic + v.adobe;
      w[`lic:set:${st}`] = pct(total, maxS);
      for (const [k, n] of Object.entries(v)) {
        t[`lic:set:${st}:${k}`] = n ? String(n) : '';
        w[`lic:set:${st}:${k}`] = pct(n, total);
      }
      t[`lic:set:${st}:tip`] = `${st}: ${plural(contas(l), 'conta ativa', 'contas ativas')} · Standard ${v.std} · Basic ${v.basic} · Adobe ${v.adobe}`;
    }
  }

  // ===== Segurança =====
  {
    const rs = filtrar.seg(base, s);
    const pcs = new Map<string, Rec>();
    for (const x of rs) if (x.pc && !pcs.has(x.pc)) pcs.set(x.pc, x);
    const eq = [...pcs.values()];
    const n = eq.length;
    const conta = (f: (x: Rec) => boolean) => eq.filter(f).length;
    const vals: Record<string, number> = {
      laps: conta((x) => !x.laps),
      av: conta((x) => !x.av),
      home: conta((x) => x.win === 'Windows 11 HOME'),
      w10: conta((x) => x.win === 'Windows 10 PRO'),
      prolaps: conta((x) => x.win !== 'Windows 11 HOME' && !x.laps),
      part: contas(rs.filter((x) => !x.pc && x.motivo === 'particular')),
    };
    for (const [k, v] of Object.entries(vals)) {
      t[`seg:${k}`] = String(v);
      t[`seg:${k}:st`] = v ? 'ruim' : 'bom';
    }
    t['seg:laps:sub'] = `cobertura ${pct1(n - vals.laps, n)} · meta 100%`;
    t['seg:av:sub'] = `cobertura ${pct1(n - vals.av, n)} · meta 100%`;

    // Equipamentos por setor: com e sem pendência de segurança; altura relativa ao setor com mais equipamentos
    const setores = porSetor(eq);
    const maxS = Math.max(...[...setores.values()].map((l) => l.length), 1);
    for (const [st, l] of setores) {
      const com = l.filter((x) => pendencias(x)).length;
      t[`seg:set:${st}:com`] = com ? String(com) : '';
      t[`seg:set:${st}:sem`] = l.length - com ? String(l.length - com) : '';
      w[`seg:set:${st}:com`] = pct(com, maxS);
      w[`seg:set:${st}:sem`] = pct(l.length - com, maxS);
      t[`seg:set:${st}:tip`] = l.length
        ? `${st}: ${plural(l.length, 'equipamento', 'equipamentos')}\n` + l.map((x) => `${x.pc} · ${x.nome}${pendencias(x) ? ` · ${pendencias(x)}` : ''}`).join('\n')
        : `${st}: sem equipamentos`;
    }
  }

  // ===== Custos: só valores em R$ =====
  {
    const rs = filtrar.cus(base, s);
    const avPreco = s.av ? Number(s.av) : AV_PRECO;
    const custo = (l: Rec[]) => custoDe(l, avPreco);
    const c = custo(rs);
    const ativas = contas(rs);
    t['cus:total'] = brl(c.total);
    t['cus:mes'] = brl(c.total / 12);
    t['cus:conta'] = brl(ativas ? c.total / ativas : 0);
    t['cus:avc'] = brl(c.av);
    t['cus:avc:sub'] = `${brl(avPreco)} por equipamento · no custo anual entra o valor cheio`;

    // Para onde vai o dinheiro: rosca com Standard, Adobe, antivírus, Basic e AnyDesk
    for (const k of ['std', 'adobe', 'av', 'basic', 'anydesk'] as const) {
      t[`cus:don:${k}`] = mil(c[k]);
      t[`cus:don:${k}:pct`] = `${Math.round(pct(c[k], c.total))}%`;
      w[`cus:don:${k}`] = pct(c[k], c.total);
    }

    // Por setor: custo anual empilhado (M365, Adobe e antivírus) e custo por conta ativa
    const setores = porSetor(rs);
    const custos = new Map([...setores].map(([st, l]) => [st, custo(l)]));
    const maxS = Math.max(...[...custos.values()].map((x) => x.total), 1);
    const porConta = new Map([...setores].map(([st, l]) => [st, contas(l) ? custos.get(st)!.total / contas(l) : 0]));
    const maxC = Math.max(...porConta.values(), 1);
    for (const [st, l] of setores) {
      const x = custos.get(st)!;
      w[`cus:set:${st}`] = pct(x.total, maxS);
      for (const k of ['m365', 'adobe', 'anydesk', 'av'] as const) {
        // O valor só vai escrito na parte que tem espaço para ele
        t[`cus:set:${st}:${k}`] = x[k] && pct(x[k], maxS) > 24 ? mil(x[k]) : '';
        w[`cus:set:${st}:${k}`] = pct(x[k], x.total);
      }
      t[`cus:set:${st}:tip`] =
        `${st}: ${brl(x.total)} por ano · M365 ${brl(x.m365)} · Adobe ${brl(x.adobe)}` + (x.anydesk ? ` · AnyDesk ${brl(x.anydesk)}` : '') + ` · antivírus ${brl(x.av)}`;
      const pc = porConta.get(st)!;
      t[`cus:cc:${st}`] = pc ? brl(pc) : '';
      w[`cus:cc:${st}`] = pct(pc, maxC);
      t[`cus:cc:${st}:tip`] = `${st}: ${brl(x.total)} por ano ÷ ${plural(contas(l), 'conta ativa', 'contas ativas')} = ${brl(pc)} por conta`;
    }
  }

  // ===== Equipamentos: o valor do parque, pelo preço de cada modelo na aba Custos =====
  {
    const es = filtrar.equ(parque(base), s);
    const valor = (e: Equip) => MODELOS[e.modelo].valor ?? 0;
    const soma = (l: Equip[]) => l.reduce((v, e) => v + valor(e), 0);
    const comValor = es.filter((e) => MODELOS[e.modelo].valor !== null);
    const semValor = es.filter((e) => MODELOS[e.modelo].valor === null);
    const est = es.filter((e) => e.estoque);
    const total = soma(es);
    t['equ:valor'] = brl(total);
    t['equ:valor:sub'] = `${comValor.length} de ${plural(es.length, 'equipamento', 'equipamentos')} com valor · os sem valor contam R$ 0`;
    t['equ:sem'] = String(semValor.length);
    t['equ:sem:st'] = semValor.length ? 'alerta' : 'bom';
    t['equ:sem:sub'] = `${plural(new Set(semValor.map((e) => e.modelo)).size, 'modelo', 'modelos')} sem valor na aba Custos da planilha`;
    t['equ:medio'] = brl(comValor.length ? total / comValor.length : 0);
    t['equ:medio:sub'] = `valor do parque ÷ ${plural(comValor.length, 'equipamento', 'equipamentos')} com valor`;
    t['equ:est'] = String(est.length);
    t['equ:est:sub'] = `${brl(soma(est))} em equipamentos parados`;

    // Valor por modelo (só os modelos com preço), na ordem fixa do mais caro no total para o mais barato
    const porModelo = MODELOS.map((_, i) => soma(es.filter((e) => e.modelo === i)));
    const maxM = Math.max(...porModelo, 1);
    MODELOS.forEach((m, i) => {
      if (m.valor === null) return;
      const n = es.filter((e) => e.modelo === i).length;
      w[`equ:mod:${i}`] = pct(porModelo[i], maxM);
      t[`equ:mod:${i}`] = porModelo[i] ? mil(porModelo[i]) : '';
      t[`equ:mod:${i}:tip`] = `${m.nome}: ${plural(n, 'equipamento', 'equipamentos')} × ${brl(m.valor)} = ${brl(porModelo[i])}`;
    });

    // Memória RAM: quantos equipamentos têm cada tamanho
    const porRam = RAMS.map((r) => es.filter((e) => MODELOS[e.modelo].ram === r).length);
    const maxR = Math.max(...porRam, 1);
    RAMS.forEach((r, i) => {
      t[`equ:ram:${i}`] = porRam[i] ? String(porRam[i]) : '';
      w[`equ:ram:${i}`] = pct(porRam[i], maxR) * 0.88;
      t[`equ:ram:${i}:tip`] = `${r === null ? 'Memória não informada' : `${r} GB`}: ${plural(porRam[i], 'equipamento', 'equipamentos')}`;
    });

    // Valor do parque por setor; o estoque fica numa barra própria, no fim
    const valores = new Map(ordemEquip.map((st) => [st, soma(es.filter((e) => e.setor === st))]));
    const maxS = Math.max(...valores.values(), 1);
    for (const [st, v] of valores) {
      const n = es.filter((e) => e.setor === st).length;
      w[`equ:set:${st}`] = pct(v, maxS);
      t[`equ:set:${st}`] = v ? mil(v) : '';
      t[`equ:set:${st}:tip`] = `${st}: ${plural(n, 'equipamento', 'equipamentos')} · ${brl(v)}`;
    }
    t['equ:tab:total'] = String(es.length);
  }

  evolucao(base, t, w);
  return { t, w };
}

// Setores do gráfico de valor do parque: os da planilha e o estoque no fim
export const ordemEquip = [...ordemSetores, EM_ESTOQUE];
// Modelos com preço, do maior valor no parque completo para o menor (ordem fixa das barras)
export const ordemModelos = MODELOS.map((m, i) => ({ i, v: m.valor === null ? -1 : parque(registros).filter((e) => e.modelo === i).length * m.valor }))
  .filter((x) => x.v >= 0)
  .sort((a, b) => b.v - a.v)
  .map((x) => x.i);

// Tabela "Modelos cadastrados" (aba Equipamentos): um modelo por linha, do mais usado para o menos
export function listaModelos(base: Rec[], s: Sel) {
  const es = filtrar.equ(parque(base), s);
  return MODELOS.map((m, i) => ({ ...m, qtd: es.filter((e) => e.modelo === i).length }))
    .filter((m) => m.qtd)
    .sort((a, b) => b.qtd - a.qtd || a.nome.localeCompare(b.nome));
}

// Lista "Equipamentos com pendência de segurança" (aba Segurança), um equipamento por linha
export function listaPendencias(base: Rec[], s: Sel) {
  const vistos = new Set<string>();
  return filtrar
    .seg(base, s)
    .filter((x) => x.pc && pendencias(x) && !vistos.has(x.pc) && vistos.add(x.pc))
    .sort((a, b) => ordemSetores.indexOf(a.setor) - ordemSetores.indexOf(b.setor));
}

// ---------- Evolução (aba Evolução) ----------
// Como no painel real, a aba compara a planilha de hoje com as fotos mensais (a cópia que o Power Automate guarda
// no dia 1). A foto de novembro é fictícia: a planilha de hoje com algumas mudanças desfeitas, para os cards de
// variação terem o que mostrar. Os colaboradores que chegam na animação entram na conta sozinhos.
export const MES_FOTO = 'nov';
export const MES_HOJE = 'dez';

function montarFoto(): Rec[] {
  const hoje = registros.filter((x) => x.n < 0);
  const gerados = hoje.slice(exemplos.length);
  const pessoa = (x: Rec) => x.tipo === 'Usuário';
  // Quem entrou em Vendas recebeu o notebook de quem saiu
  const troca = gerados.find((x) => pessoa(x) && x.pc && x.setor === 'Vendas')!;
  // Uma conta passou de Basic para Standard
  const licenca = gerados.find((x) => pessoa(x) && x.lic === 'Standard' && x !== troca)!;
  // Um equipamento ganhou o antivírus no mês (na foto ainda estava sem)
  const ganhouAv = gerados.find((x) => x.pc && x.av && x.laps && x.win === 'Windows 11 PRO' && x !== troca && x !== licenca)!;
  // Um Windows 10 antigo saiu e a pessoa ficou sem equipamento da empresa
  const devolveu = gerados.find((x) => pessoa(x) && !x.pc && x !== licenca)!;
  return hoje
    .filter((x) => x.nome !== 'Carla Mendes' && x.nome !== 'Diego Rocha')
    .map((x): Rec => {
      if (x === troca) return { ...x, nome: 'Lucas Teixeira', email: emailDe('Lucas Teixeira') };
      if (x === licenca) return { ...x, lic: 'Basic' };
      if (x === ganhouAv) return { ...x, av: false };
      if (x === devolveu) return { ...x, pc: 'NTB-099', modelo: CLASSIC, win: 'Windows 10 PRO', laps: true, av: true, selo: 'PAT-099', motivo: null };
      if (x.nome === 'Ana Souza') return { ...x, laps: false };
      return x;
    });
}
export const fotoAnterior = montarFoto();

const primeiroPor = (rs: Rec[], chave: (x: Rec) => string) => {
  const m = new Map<string, Rec>();
  for (const x of rs) if (chave(x) && !m.has(chave(x))) m.set(chave(x), x);
  return m;
};

// ----- Um mês (empresa toda, sem filtros) -----
export const LICS_EVO = [
  ['std', 'Standard', 'nb-ouro'],
  ['basic', 'Basic', 'nb-prata'],
  ['adobe', 'Adobe', 'nb-roxo'],
  ['anydesk', 'AnyDesk', 'nb-coral'],
] as const;
// As partes do custo: as licenças e o antivírus
export const PARTES_DIF = [
  ['std', 'M365 Standard', 'nb-ouro'],
  ['basic', 'M365 Basic', 'nb-prata'],
  ['adobe', 'Adobe', 'nb-roxo'],
  ['anydesk', 'AnyDesk', 'nb-coral'],
  ['av', 'Antivírus', 'nb-ciano'],
] as const;
type LicK = (typeof LICS_EVO)[number][0];
type CustoK = (typeof PARTES_DIF)[number][0];
type Mes = { eq: number; semLaps: number; semAv: number | null; pend: number | null; n: Record<LicK, number | null>; custo: Record<CustoK | 'total', number> };

function resumo(rs: Rec[]): Mes {
  const eq = [...primeiroPor(rs, (x) => x.pc).values()];
  const { std, basic, adobe, anydesk, av, total } = custoDe(rs);
  return {
    eq: eq.length,
    semLaps: eq.filter((x) => !x.laps).length,
    semAv: eq.filter((x) => !x.av).length,
    pend: eq.filter((x) => pendencias(x)).length,
    n: {
      std: contas(rs.filter((x) => x.lic === 'Standard')),
      basic: contas(rs.filter((x) => x.lic === 'Basic')),
      adobe: contas(rs.filter((x) => x.adobe)),
      anydesk: contas(rs.filter((x) => x.anydesk)),
    },
    custo: { std, basic, adobe, anydesk, av, total },
  };
}

// Meses antes da foto: diferenças fixas em relação a ela. null = a planilha daquele mês ainda não tinha a coluna:
// o gráfico mostra "sem dado" em vez de zero, e o custo daquela licença só entra no mês em que a coluna aparece
export const MESES = ['jul', 'ago', 'set', 'out', MES_FOTO, MES_HOJE] as const;
type Dif = { eq: number; laps: number; av: number | null } & Record<LicK, number | null>;
const ANTES: Dif[] = [
  { eq: -9, laps: 9, av: null, std: -16, basic: null, adobe: null, anydesk: null },
  { eq: -6, laps: 7, av: null, std: -11, basic: -6, adobe: null, anydesk: null },
  { eq: -4, laps: 5, av: 6, std: -6, basic: -4, adobe: null, anydesk: null },
  { eq: -2, laps: 3, av: 3, std: -3, basic: -1, adobe: -1, anydesk: null },
];

function mesAntes(F: Mes, d: Dif): Mes {
  const eq = F.eq + d.eq;
  const semLaps = F.semLaps + d.laps;
  const semAv = d.av === null ? null : F.semAv! + d.av;
  const n = Object.fromEntries(LICS_EVO.map(([k]) => [k, d[k] === null ? null : F.n[k]! + d[k]!])) as Record<LicK, number | null>;
  const custo = {
    std: (n.std ?? 0) * PRECO.Standard,
    basic: (n.basic ?? 0) * PRECO.Basic,
    adobe: (n.adobe ?? 0) * PRECO.Adobe,
    anydesk: (n.anydesk ?? 0) * PRECO.AnyDesk,
    av: semAv === null ? 0 : (eq - semAv) * AV_PRECO,
    total: 0,
  };
  custo.total = custo.std + custo.basic + custo.adobe + custo.anydesk + custo.av;
  // Sem pendência só existe se o mês tem LAPS e antivírus
  return { eq, semLaps, semAv, pend: semAv === null ? null : Math.max(semLaps, semAv) + 2, n, custo };
}

export const SERIES_EVO = [
  ['laps', 'LAPS', 'ouro'],
  ['av', 'Antivírus', 'ciano'],
  ['ok', 'Sem pendência de segurança', 'verde'],
] as const;

const virgula = (v: number, casas = 1) => v.toFixed(casas).replace('.', ',');
const sinal = (v: number, txt = String(Math.abs(v))) => (v > 0 ? `+${txt}` : v < 0 ? `−${txt}` : 'igual');
// Valor em milhares, sem o "R$" (os gráficos mês a mês dizem "R$ mil" no título)
const k1 = (v: number) => virgula(v / 1000);

function evolucao(base: Rec[], t: Record<string, string>, w: Record<string, number>) {
  const A = resumo(fotoAnterior);
  const N = resumo(base);
  const meses = [...ANTES.map((d) => mesAntes(A, d)), A, N];
  const de = (a: string, n: string) => `${MES_FOTO} ${a} → ${MES_HOJE} ${n}`;
  const tom = (d: number, melhora: 1 | -1 | 0) => (!d || !melhora ? 'neutro' : d * melhora > 0 ? 'bom' : 'ruim');

  // Cards: o número grande é a variação desde a foto, para não repetir os valores das outras abas
  const dPend = N.pend! - A.pend!;
  t['evo:pend'] = sinal(dPend);
  t['evo:pend:sub'] = de(String(A.pend), String(N.pend));
  t['evo:pend:st'] = tom(dPend, -1);

  // % compara os valores já arredondados (evita "+0,0 pp")
  const [avA, avN] = [pct(A.eq - A.semAv!, A.eq), pct(N.eq - N.semAv!, N.eq)].map((v) => Number(v.toFixed(1)));
  const dAv = Number((avN - avA).toFixed(1));
  t['evo:av'] = sinal(dAv, `${virgula(Math.abs(dAv))} pp`);
  t['evo:av:sub'] = de(`${virgula(avA)}%`, `${virgula(avN)}%`);
  t['evo:av:st'] = tom(dAv, 1);

  const dEq = N.eq - A.eq;
  t['evo:eq'] = sinal(dEq);
  t['evo:eq:sub'] = de(String(A.eq), String(N.eq));
  t['evo:eq:st'] = 'neutro';

  const dCusto = N.custo.total - A.custo.total;
  t['evo:custo'] = sinal(Math.round(dCusto), brl(Math.abs(dCusto)));
  t['evo:custo:sub'] = de(brl(A.custo.total), brl(N.custo.total));
  t['evo:custo:st'] = Math.round(dCusto) > 0 ? 'alta' : tom(Math.round(dCusto), -1);

  // Cobertura de segurança mês a mês: % dos equipamentos, uma linha por série e a meta de 100%
  const cob = meses.map((m) => ({
    laps: 100 - pct(m.semLaps, m.eq),
    av: m.semAv === null ? null : 100 - pct(m.semAv, m.eq),
    ok: m.pend === null ? null : 100 - pct(m.pend, m.eq),
  }));
  const menor = Math.min(...cob.flatMap((m) => [m.laps, m.av, m.ok]).filter((v): v is number => v !== null));
  const lo = menor - (100 - menor) * 0.3;
  const hi = 100 + (100 - lo) * 0.08;
  const y = (v: number) => 100 - ((v - lo) / (hi - lo)) * 100;
  const aria: string[] = [];
  for (const [k, rotulo] of SERIES_EVO) {
    const pts: string[] = [];
    cob.forEach((m, i) => {
      const v = m[k];
      if (v === null) return;
      pts.push(`${5 + (i * 90) / (meses.length - 1)} ${y(v)}`);
      w[`evo:lg:${k}:${i}`] = y(v);
      t[`evo:lg:${k}:${i}`] = `${virgula(v)}%`;
    });
    t[`evo:lg:${k}:d`] = `M ${pts.join(' L ')}`;
    aria.push(`${rotulo}: ${cob.map((m, i) => `${MESES[i]} ${m[k] === null ? 'sem dado' : `${virgula(m[k]!)}%`}`).join(', ')}`);
  }
  t['evo:lg:meta:d'] = `M 0 ${y(100)} L 100 ${y(100)}`;
  t['evo:lg:aria'] = `Cobertura de segurança mês a mês, meta de 100%. ${aria.join('. ')}`;

  // Por que o custo anual mudou: quanto cada parte somou (para cima) ou tirou (para baixo) em relação ao mês anterior
  const difs = meses.slice(1).map((m, j) => PARTES_DIF.map(([k]) => m.custo[k] - meses[j].custo[k]));
  const somaSe = (l: number[], f: (v: number) => boolean) => l.filter(f).reduce((a, b) => a + b, 0);
  const maxPos = Math.max(...difs.map((d) => somaSe(d, (v) => v > 0)), 1);
  const maxNeg = Math.max(...difs.map((d) => -somaSe(d, (v) => v < 0)));
  const escala = maxPos * 1.2 + maxNeg * 1.1;
  const zero = pct(maxNeg * 1.1, escala);
  w['evo:dif:zero'] = zero;
  const ariaDif: string[] = [];
  difs.forEach((d, j) => {
    let cima = zero;
    let baixo = zero;
    PARTES_DIF.forEach(([k], p) => {
      const v = d[p];
      const h = pct(Math.abs(v), escala);
      if (v >= 0) {
        w[`evo:dif:${j}:${k}:b`] = cima;
        cima += h;
      } else {
        baixo -= h;
        w[`evo:dif:${j}:${k}:b`] = baixo;
      }
      w[`evo:dif:${j}:${k}:h`] = h;
      t[`evo:dif:${j}:${k}`] = h > 11 ? k1(Math.abs(v)) : '';
    });
    const liq = Math.round(d.reduce((a, b) => a + b, 0));
    t[`evo:dif:${j}`] = liq ? sinal(liq, k1(Math.abs(liq))) : '0';
    w[`evo:dif:${j}:tot`] = cima;
    const partes = PARTES_DIF.flatMap(([, r], p) => (Math.round(d[p]) ? [`${r} ${sinal(Math.round(d[p]), brl(Math.abs(d[p])))}`] : []));
    t[`evo:dif:${j}:tip`] = `${MESES[j]} → ${MESES[j + 1]}: ${partes.length ? partes.join(' · ') : 'sem mudança'}`;
    ariaDif.push(t[`evo:dif:${j}:tip`]);
  });
  t['evo:dif:aria'] = `Por que o custo anual mudou. ${ariaDif.join('. ')}`;

  // Contas por licença, mês a mês (colunas empilhadas); licença sem coluna na planilha fica de fora
  const maxN = Math.max(...meses.map((m) => LICS_EVO.reduce((s, [k]) => s + (m.n[k] ?? 0), 0)), 1) * 1.06;
  const ariaN: string[] = [];
  meses.forEach((m, i) => {
    let b = 0;
    for (const [k] of LICS_EVO) {
      const v = m.n[k] ?? 0;
      const h = pct(v, maxN);
      w[`evo:cpl:${i}:${k}:b`] = b;
      w[`evo:cpl:${i}:${k}:h`] = h;
      t[`evo:cpl:${i}:${k}`] = v && h > 9 ? String(v) : '';
      b += h;
    }
    t[`evo:cpl:${i}:tip`] = `${MESES[i]}: ${LICS_EVO.map(([k, r]) => `${r} ${m.n[k] ?? 'sem dado'}`).join(' · ')}`;
    ariaN.push(t[`evo:cpl:${i}:tip`]);
  });
  t['evo:cpl:aria'] = `Contas por licença. ${ariaN.join('. ')}`;

  // Custo anual de licenças, mês a mês
  const maxC = Math.max(...meses.map((m) => m.custo.total), 1) * 1.15;
  meses.forEach((m, i) => {
    w[`evo:ca:${i}:h`] = pct(m.custo.total, maxC);
    t[`evo:ca:${i}`] = k1(m.custo.total);
    t[`evo:ca:${i}:tip`] = `${MESES[i]}: ${brl(m.custo.total)} por ano`;
  });
  t['evo:ca:aria'] = `Custo anual de licenças. ${meses.map((_, i) => t[`evo:ca:${i}:tip`]).join('. ')}`;
}

// Rosca: círculo de perímetro 100; cada fatia começa onde a anterior terminou, com uma folga pequena entre elas
export function rosca(fatias: number[]) {
  let ini = 0;
  return fatias.map((p) => {
    const g = p > 1 ? 0.6 : 0;
    const d = { dash: `${Math.max(p - g, 0)} ${100 - p + g}`, offset: String(-ini) };
    ini += p;
    return d;
  });
}
