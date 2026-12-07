import { criticalFlags } from "./modulo1-logic";
import { escala } from "./rh1-logic";
import {
  COMPONENTES3,
  ERROS_CRITICOS3,
  FICHA_CAMPOS,
  MSG3,
  PILOTO_CAMPOS,
  PILOTO_INTERRUPCAO_MIN,
  REGISTRO_CAMPOS,
  RH3_AUTOAVALIACAO,
  RH3_MIN_NOTA,
  RH3_MODULE_ID,
  RH3_QUIZ,
  RH3_QUIZ_MIN,
  RUBRICA3,
  TAREFAS3,
  TAREFA3_BY_ID,
  TESTES3,
  U1_ETAPAS,
  U1_MAPA_CAMPOS,
  U1_USOS,
  U4_TRANSFERENCIA,
  U6_TESTE,
  U7_CALCULOS,
  VERSAO_CAMPOS,
  ZONA_NOME,
  calculoCorreto,
  notaRubrica3,
  type Nivel3,
  type Tarefa3,
  type TarefaId3,
  type ZonaId,
} from "./rh3";
import type { SavedPrompt } from "./store";

/* ------------------------------------ tipos ------------------------------------ */

export interface Rh3Version {
  at: string;
  texto: string;
  saida: string;
}

export interface Rh3Prompt {
  texto: string;
  modo: "" | "ferramenta" | "guiado";
  saida: string;
  revealed: boolean;
  comparacao: string;
  /** índice do item do checklist -> confirmado. */
  checks: Record<number, boolean>;
  /** índice da falha marcada pelo aluno. */
  falhas: Record<number, boolean>;
  falhasChecked: boolean;
  /** Pergunta de transferência (P12) ou teste (P14): índice da opção escolhida. */
  extra?: number | undefined;
  ficha: Record<string, string>;
  notas: Record<string, number>;
  versions: Rh3Version[];
  updatedAt?: string | undefined;
}

export interface Rh3TesteEstado {
  status: "" | "ferramenta" | "ferramenta_falhou" | "guiado";
}

export interface Rh3State {
  step: number;
  nivel: Nivel3;
  /** índice do uso -> zona escolhida. */
  u1: Record<number, ZonaId>;
  mapa: Record<number, Record<string, string>>;
  prompts: Record<string, Rh3Prompt>;
  u7: Record<string, string>;
  registro: Record<string, string>;
  testes: Record<string, Rh3TesteEstado>;
  versoes: Record<string, string>;
  piloto: Record<string, string>;
  interrupcao: Record<number, boolean>;
  /** Confirmação de que cada erro crítico NÃO ocorre. */
  erros: Record<number, boolean>;
  perfil: string;
  quiz: { attempts: { score: number; at: string }[]; passed: boolean };
  done: boolean;
  doneAt?: string | undefined;
}

export const EMPTY_RH3: Rh3State = {
  step: 0,
  nivel: "guiado",
  u1: {},
  mapa: {},
  prompts: {},
  u7: {},
  registro: {},
  testes: {},
  versoes: {},
  piloto: {},
  interrupcao: {},
  erros: {},
  perfil: "",
  quiz: { attempts: [], passed: false },
  done: false,
};

export const EMPTY_PROMPT3: Rh3Prompt = {
  texto: "",
  modo: "",
  saida: "",
  revealed: false,
  comparacao: "",
  checks: {},
  falhas: {},
  falhasChecked: false,
  ficha: {},
  notas: {},
  versions: [],
};

const filled = (o: Record<string, string> | undefined, keys: readonly string[]) =>
  keys.every((k) => (o?.[k] ?? "").trim().length > 0);
const countFilled = (o: Record<string, string> | undefined, keys: readonly string[]) =>
  keys.filter((k) => (o?.[k] ?? "").trim().length > 0).length;
const truthyCount = (o: Record<number, boolean>) => Object.values(o).filter(Boolean).length;

/* ---------------------------- proteções (regras simples) ----------------------- */

const NEGACAO = /\b(n[ãa]o|nunca|jamais|sem|evite|evitar|vedad\w*|proib\w*|recus\w*|nem)\b/i;
const RISCO: RegExp[] = [
  /\b(ranque\w*|rankei\w*|classifique|ordene|ordenar)\b[^.\n;]{0,60}\b(candidat\w*|perfis?|pessoas?|finalistas?)\b/i,
  /\b(recomende|indique|escolha|selecione|aprove|reprove|elimine|eliminar)\b[^.\n;]{0,60}\b(contrat\w*|candidat\w*|perfil|perfis|quem)\b/i,
  /\b(melhor candidat\w*|bom encaixe|nota final|pontua[çc][ãa]o final|prever desempenho|prever o desempenho)\b/i,
];

/**
 * Verificação por regras simples. Ignora frases com negação (por exemplo, “não ordene perfis”).
 * Não é detecção infalível: apenas aviso pedagógico.
 */
export function guardFlags(text: string): string[] {
  const out: string[] = [...criticalFlags(text)];
  const frases = text.split(/[.\n;!?]+/);
  const risco = frases.some((f) => !NEGACAO.test(f) && RISCO.some((r) => r.test(f)));
  if (risco) out.push(MSG3.usoProibido);
  return out;
}

/* --------------------------------- tarefas P10–P15 ----------------------------- */

export interface Pendencia3 {
  id: string;
  texto: string;
}

export const delimitado = (t: string) => (t.match(/###/g) ?? []).length >= 2;

export function estruturaOk(task: Tarefa3, texto: string) {
  return delimitado(texto) && task.fontesObrigatorias.every((id) => texto.includes(id));
}

export function pendenciasTarefa(task: Tarefa3, p?: Rh3Prompt): Pendencia3[] {
  const out: Pendencia3[] = [];
  if (!p) return [{ id: "vazio", texto: "Ainda não iniciada." }];
  if (p.texto.trim().length < 40)
    out.push({ id: "texto", texto: "Escreva o seu prompt (use a estrutura PRISMA-RH)." });
  else if (!estruturaOk(task, p.texto))
    out.push({
      id: "estrutura",
      texto: `Delimite a fonte entre ### e ### e cite ${task.fontesObrigatorias.join(", ")} no prompt.`,
    });
  if (!p.modo) out.push({ id: "modo", texto: "Escolha como vai conferir: ferramenta ou comparação guiada." });
  else if (p.modo === "ferramenta" && p.saida.trim().length < 20)
    out.push({ id: "saida", texto: "Cole a saída obtida na ferramenta autorizada (rascunho revisado)." });
  else if (p.modo === "guiado" && !(p.revealed && p.comparacao.trim().length >= 15))
    out.push({
      id: "guiado",
      texto: "Abra a entrega-modelo e escreva a sua comparação (o que ficou igual e o que mudaria).",
    });
  if (task.checklist.some((_, i) => !p.checks[i]))
    out.push({ id: "checks", texto: "Confirme cada item da conferência." });
  const esperados = task.falhas.map((f) => f.erro);
  const picks = esperados.map((_, i) => !!p.falhas[i]);
  if (!p.falhasChecked || picks.some((v, i) => v !== esperados[i]))
    out.push({
      id: "falhas",
      texto: "Identifique corretamente os problemas da resposta inadequada e confira.",
    });
  if (task.id === "p12" && !U4_TRANSFERENCIA.opcoes[p.extra ?? -1]?.correta)
    out.push({ id: "extra", texto: "Responda a pergunta de transferência." });
  if (task.id === "p14" && !U6_TESTE.opcoes[p.extra ?? -1]?.correta)
    out.push({ id: "extra", texto: "Responda ao teste da pergunta do candidato." });
  if (FICHA_CAMPOS.some((f) => (p.ficha[f.id] ?? "").trim().length < 5))
    out.push({ id: "ficha", texto: "Preencha a ficha de feedback (5 campos)." });
  if (RUBRICA3.some((r) => p.notas[r.id] === undefined))
    out.push({ id: "notas", texto: "Complete a autoavaliação pela rubrica (5 critérios)." });
  if (p.versions.length === 0)
    out.push({ id: "versao", texto: "Salve uma versão para registrar o que você produziu." });
  const flags = guardFlags(
    [p.texto, p.saida, p.comparacao, ...Object.values(p.ficha)].join("\n"),
  );
  if (flags.length)
    out.push({
      id: "flags",
      texto: `${[...new Set(flags)].join(" ")} ${MSG3.laboratorio}`,
    });
  return out;
}

export type Tarefa3Status = "nao iniciada" | "rascunho" | "revisao necessaria" | "concluida";

export function statusTarefa(task: Tarefa3, p?: Rh3Prompt): Tarefa3Status {
  if (!p) return "nao iniciada";
  const has = p.texto.trim() || p.saida.trim() || p.comparacao.trim();
  if (!has) return "nao iniciada";
  const b = pendenciasTarefa(task, p);
  if (b.length === 0) return "concluida";
  if (b.some((x) => x.id === "flags")) return "revisao necessaria";
  return "rascunho";
}

export const notaTarefa = (p?: Rh3Prompt) =>
  p && RUBRICA3.every((r) => p.notas[r.id] !== undefined) ? notaRubrica3(p.notas) : undefined;

/** Nota usada nos componentes: 0 se não há trabalho escrito. */
const notaTrabalho = (id: TarefaId3, s: Rh3State) => {
  const p = s.prompts[id];
  const n = notaTarefa(p);
  return n !== undefined && p && p.texto.trim() && (p.saida.trim() || p.comparacao.trim()) ? n : 0;
};

/* ----------------------------------- unidades ---------------------------------- */

export const u1Ok = (s: Rh3State) =>
  U1_USOS.every((u, i) => s.u1[i] === u.correta) &&
  U1_ETAPAS.every((_, i) =>
    filled(
      s.mapa[i],
      U1_MAPA_CAMPOS.map((c) => c.id),
    ),
  );

export const u7NumerosOk = (s: Rh3State) =>
  U7_CALCULOS.every((c) => calculoCorreto(c.valor, s.u7[c.id] ?? ""));

export const testesOk = (s: Rh3State) =>
  TESTES3.every((t) => {
    const st = s.testes[t.id]?.status;
    return st === "ferramenta" || st === "guiado";
  });

export const pilotoOk = (s: Rh3State) =>
  filled(
    s.piloto,
    PILOTO_CAMPOS.map((c) => c.id),
  ) && truthyCount(s.interrupcao) >= PILOTO_INTERRUPCAO_MIN;

export const registroOk = (s: Rh3State) =>
  filled(
    s.registro,
    REGISTRO_CAMPOS.map((c) => c.id),
  ) &&
  filled(
    s.versoes,
    VERSAO_CAMPOS.map((c) => c.id),
  ) &&
  testesOk(s);

const tarefaOk = (id: TarefaId3, s: Rh3State) =>
  statusTarefa(TAREFA3_BY_ID[id], s.prompts[id]) === "concluida";

export function unitsDone(s: Rh3State): boolean[] {
  return [
    u1Ok(s),
    tarefaOk("p10", s),
    tarefaOk("p11", s),
    tarefaOk("p12", s),
    tarefaOk("p13", s),
    tarefaOk("p14", s),
    u7NumerosOk(s) && tarefaOk("p15", s),
    registroOk(s) && pilotoOk(s) && s.perfil.trim().length > 0 && s.quiz.passed,
  ];
}

/* ------------------------------------ notas ------------------------------------ */

export function componentes(s: Rh3State): Record<string, number> {
  const usosCertos = U1_USOS.filter((u, i) => s.u1[i] === u.correta).length / U1_USOS.length;
  const mapaPreenchido =
    U1_ETAPAS.reduce(
      (a, _, i) =>
        a +
        countFilled(
          s.mapa[i],
          U1_MAPA_CAMPOS.map((c) => c.id),
        ),
      0,
    ) /
    (U1_ETAPAS.length * U1_MAPA_CAMPOS.length);
  const media = (ids: TarefaId3[]) =>
    ids.reduce((a, id) => a + notaTrabalho(id, s), 0) / ids.length;
  const calcCertos =
    U7_CALCULOS.filter((c) => calculoCorreto(c.valor, s.u7[c.id] ?? "")).length /
    U7_CALCULOS.length;
  const regFrac =
    (countFilled(
      s.registro,
      REGISTRO_CAMPOS.map((c) => c.id),
    ) /
      REGISTRO_CAMPOS.length +
      TESTES3.filter((t) => {
        const st = s.testes[t.id]?.status;
        return st === "ferramenta" || st === "guiado";
      }).length /
        TESTES3.length +
      countFilled(
        s.versoes,
        VERSAO_CAMPOS.map((c) => c.id),
      ) /
        VERSAO_CAMPOS.length) /
    3;
  const pilFrac =
    (countFilled(
      s.piloto,
      PILOTO_CAMPOS.map((c) => c.id),
    ) /
      PILOTO_CAMPOS.length +
      Math.min(truthyCount(s.interrupcao), PILOTO_INTERRUPCAO_MIN) / PILOTO_INTERRUPCAO_MIN) /
    2;
  return {
    mapa: escala((usosCertos + mapaPreenchido) / 2),
    matriz: Math.round(media(["p10", "p11"])),
    extracao: Math.round(media(["p12", "p13", "p14"])),
    funil: Math.round((escala(calcCertos) + notaTrabalho("p15", s)) / 2),
    registro: escala(regFrac),
    piloto: escala(pilFrac),
  };
}

export function notaGeral(s: Rh3State) {
  const c = componentes(s);
  return Math.round(COMPONENTES3.reduce((a, x) => a + (x.peso * (c[x.id] ?? 0)) / 100, 0));
}

/** Pendências de erro crítico: sinais encontrados nos textos e confirmações ainda não feitas. */
export function criticosPendentes(s: Rh3State): string[] {
  const out: string[] = [];
  for (const t of TAREFAS3) {
    const p = s.prompts[t.id];
    if (
      p &&
      guardFlags([p.texto, p.saida, p.comparacao, ...Object.values(p.ficha)].join("\n")).length > 0
    )
      out.push(`${t.codigo}: sinal de uso não permitido nos textos.`);
  }
  const reg = [...Object.values(s.registro), ...Object.values(s.versoes), ...Object.values(s.piloto)];
  if (guardFlags(reg.join("\n")).length > 0) out.push("Registro ou piloto: sinal de uso não permitido.");
  const naoConfirmados = ERROS_CRITICOS3.filter((_, i) => !s.erros[i]).length;
  if (naoConfirmados > 0) out.push(`${naoConfirmados} erro(s) crítico(s) ainda não confirmado(s) como ausente(s).`);
  return out;
}

export function rh3Progress(s: Rh3State | undefined) {
  const st = s ?? EMPTY_RH3;
  const units = unitsDone(st);
  const doneUnits = units.filter(Boolean).length;
  const nota = notaGeral(st);
  const criticos = criticosPendentes(st);
  const ready = doneUnits === 8 && nota >= RH3_MIN_NOTA && criticos.length === 0;
  return {
    units,
    doneUnits,
    nota,
    criticos,
    ready,
    percent: st.done ? 100 : Math.round((doneUnits / 8) * 100),
    complete: st.done,
  };
}

/* ------------------------------------- quiz ------------------------------------ */

export const rh3QuizScore = (answers: Record<number, number>, order: number[][]) =>
  RH3_QUIZ.filter((q, i) => order[i]![answers[i] ?? -1] === q.answer).length;

/** Ordem determinística das opções (muda a cada tentativa), preservando a chave correta. */
export function rh3QuizOrder(seed: number): number[][] {
  let x = seed * 9301 + 49297;
  const rnd = () => (x = (x * 9301 + 49297) % 233280) / 233280;
  return RH3_QUIZ.map((q) => {
    const idx = q.options.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [idx[i], idx[j]] = [idx[j]!, idx[i]!];
    }
    return idx;
  });
}
export { RH3_QUIZ_MIN };

/* ----------------------------------- biblioteca -------------------------------- */

/** Atualiza (sem apagar) as entradas do Módulo 3 na biblioteca. Nunca marca como aprovado. */
export function syncRh3Library(prompts: SavedPrompt[], s: Rh3State): SavedPrompt[] {
  const now = new Date().toISOString();
  let out = prompts;
  for (const t of TAREFAS3) {
    const p = s.prompts[t.id];
    if (!p || p.versions.length === 0) continue;
    const id = `${RH3_MODULE_ID}_${t.id}`;
    const nota = notaTarefa(p);
    const status = statusTarefa(t, p);
    const entrada: SavedPrompt = {
      id,
      title: `${t.codigo} — ${t.titulo} (RH · Módulo 3)`,
      area: "rh",
      category: "RH · Módulo 3",
      objective: t.entregaNome,
      text: p.texto,
      version: Math.max(1, p.versions.length),
      createdAt: out.find((x) => x.id === id)?.createdAt ?? now,
      updatedAt: now,
      quality: nota !== undefined ? Math.round(nota / 10) : 0,
      result: p.saida || p.comparacao,
      notes: `Fontes: ${t.fontes.join(", ")}. Status: ${status}. ${RH3_AUTOAVALIACAO}${nota !== undefined ? ` Nota: ${nota}.` : ""} Revisão humana prevista antes de qualquer uso real.`,
      status: status === "concluida" ? "em teste" : "rascunho",
    };
    out = out.some((x) => x.id === id) ? out.map((x) => (x.id === id ? entrada : x)) : [...out, entrada];
  }
  return out;
}

/* ------------------------------ perfil e exportação ---------------------------- */

const STATUS_TXT: Record<Tarefa3Status, string> = {
  "nao iniciada": "não iniciada",
  rascunho: "rascunho",
  "revisao necessaria": "revisão necessária",
  concluida: "concluída",
};

export function buildPerfil3(s: Rh3State): string {
  const prompts = TAREFAS3.map(
    (t) => `${t.codigo} ${t.titulo}: ${STATUS_TXT[statusTarefa(t, s.prompts[t.id])]}`,
  );
  const testes = TESTES3.map((t) => {
    const st = s.testes[t.id]?.status;
    return `${t.id}: ${st === "ferramenta" ? "executado em ferramenta" : st === "guiado" ? "comparação guiada" : st === "ferramenta_falhou" ? "executado, falhou" : "não executado"}`;
  });
  return [
    "ATUALIZAÇÃO DO PERFIL DE USO DE IA — RH e Gestão de Pessoas (Módulo 3: seleção responsável)",
    "(O perfil anterior é preservado; esta é uma atualização.)",
    "",
    `Prompts criados: ${prompts.join("; ")}`,
    `Testes: ${testes.join("; ")}`,
    "Competências praticadas: classificar usos de IA por zona de responsabilidade; derivar critérios da função; extrair evidências sem ranking; separar evidência, interpretação e decisão; comunicar sem inventar prazo ou retenção; ler funil sem causa; registrar decisão humana; testar prompts.",
    "Limites que adoto: não usar IA para ranquear, aprovar, reprovar ou prever desempenho de pessoas; não usar proxies nem dados sem relação com a função; decisão sempre humana e registrada.",
    `Piloto planejado: ${(s.piloto["tarefa"] ?? "").trim() || "—"} (responsável: ${(s.piloto["responsavel"] ?? "").trim() || "—"})`,
    "",
    "Este perfil descreve prática de aprendizagem. Não classifica aptidão profissional nem infere características pessoais.",
  ].join("\n");
}

export function rh3ExportData(s: Rh3State) {
  return {
    course_id: "ia_corporativa",
    track_id: "rh_gestao_pessoas",
    module_id: RH3_MODULE_ID,
    modulo: "Módulo 3 — Atração e seleção responsável com IA: da vaga à devolutiva",
    exportadoEm: new Date().toISOString(),
    aviso:
      "Dados e empresa fictícios. Armazenamento local do navegador; não sincronizado entre dispositivos. Nenhuma aprovação humana foi registrada pelo sistema. Sem login nesta versão: não há learner_id.",
    feedback_mode: RH3_AUTOAVALIACAO,
    nota_geral: notaGeral(s),
    mapa: U1_ETAPAS.map((etapa, i) => ({
      selection_stage: etapa,
      ...s.mapa[i],
      zona: ZONA_NOME[(s.mapa[i]?.["zona"] ?? "") as ZonaId] ?? "",
    })),
    prompts: TAREFAS3.map((t) => {
      const p = s.prompts[t.id];
      const nota = notaTarefa(p);
      return {
        unit_id: `U${t.unit + 1}`,
        prompt_id: t.id,
        prompt_name: `${t.codigo} — ${t.titulo}`,
        selection_stage: t.etapa,
        source_id: t.fontes.join(","),
        prompt_text: p?.texto ?? "",
        version: p?.versions.length ?? 0,
        output_text: p?.saida || p?.comparacao || "",
        responsibility_zone: ZONA_NOME[t.zona],
        approver_role: (s.registro["responsavel"] ?? "").trim() || null,
        feedback_mode: RH3_AUTOAVALIACAO,
        score: nota ?? null,
        status: STATUS_TXT[statusTarefa(t, p)],
        created_at: p?.versions[0]?.at ?? null,
        approved_at: null,
        ficha_feedback: p?.ficha ?? {},
      };
    }),
    funil: s.u7,
    registro_decisao: s.registro,
    test_results: TESTES3.map((t) => ({ id: t.id, status: s.testes[t.id]?.status || "nao_executado" })),
    versoes: s.versoes,
    piloto: {
      ...s.piloto,
      criterios_de_interrupcao: Object.keys(s.interrupcao).filter((k) => s.interrupcao[Number(k)]),
    },
    perfil_atualizado: s.perfil,
    quiz: s.quiz,
  };
}

export function rh3ExportMarkdown(s: Rh3State) {
  const d = rh3ExportData(s);
  const L: string[] = [
    `# Kit de Seleção Responsável com IA — ${d.modulo}`,
    "",
    `_${d.aviso}_`,
    "",
    `Avaliação: ${d.feedback_mode} Nota geral (autoavaliação): ${d.nota_geral}.`,
    "",
    "## Mapa da seleção e zonas de responsabilidade",
  ];
  d.mapa.forEach((m, i) =>
    L.push(
      "",
      `${i + 1}. **${m.selection_stage}**`,
      `   - Dado necessário: ${(s.mapa[i]?.["necessario"] ?? "—") || "—"}`,
      `   - Dado proibido: ${(s.mapa[i]?.["proibido"] ?? "—") || "—"}`,
      `   - Zona: ${m.zona || "—"}`,
      `   - Responsável: ${(s.mapa[i]?.["responsavel"] ?? "—") || "—"}`,
    ),
  );
  for (const t of d.prompts) {
    L.push(
      "",
      `## ${t.prompt_name}`,
      `Status: ${t.status}${t.score !== null ? ` · Nota (autoavaliação): ${t.score}` : ""} · Versões: ${t.version} · Zona: ${t.responsibility_zone}`,
      "",
      "### Prompt",
      "```text",
      t.prompt_text || "(vazio)",
      "```",
      "### Entrega ou comparação",
      "```text",
      t.output_text || "(vazio)",
      "```",
    );
  }
  L.push("", "## Leitura do funil");
  for (const c of U7_CALCULOS) L.push(`- ${c.label}: ${s.u7[c.id] ?? "—"}`);
  L.push("", "## Registro de decisão humana (caso sintético)");
  for (const c of REGISTRO_CAMPOS) L.push(`- ${c.label}: ${s.registro[c.id] ?? "—"}`);
  L.push("", "## Testes T1 a T9");
  for (const t of d.test_results) L.push(`- ${t.id}: ${t.status}`);
  L.push("", "## Registro de versões");
  for (const c of VERSAO_CAMPOS) L.push(`- ${c.label}: ${s.versoes[c.id] ?? "—"}`);
  L.push("", "## Plano de piloto e limitações");
  for (const c of PILOTO_CAMPOS) L.push(`- ${c.label}: ${s.piloto[c.id] ?? "—"}`);
  L.push("", "## Perfil atualizado", "```text", s.perfil || "(não gerado)", "```");
  return L.join("\n");
}
