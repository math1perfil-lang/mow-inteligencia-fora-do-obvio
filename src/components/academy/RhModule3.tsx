import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Bullets, Choice, CodeBlock, Field, Panel, Result, Selo } from "./ui";
import { getSaveStatus, updateAcademy, useAcademy } from "@/lib/academy/store";
import {
  COMPONENTES3,
  COMPONENTES3_NOTA,
  ENTREGA_FINAL,
  ERROS_CRITICOS3,
  ERROS_CRITICOS3_PERGUNTA,
  FICHA_CAMPOS,
  FICHA_DICA,
  FONTES3,
  MSG3,
  NIVEIS3,
  PILOTO_AVISO,
  PILOTO_CAMPOS,
  PILOTO_DIAS,
  PILOTO_INTERRUPCAO,
  PILOTO_INTERRUPCAO_MIN,
  PRISMA_NOTA,
  PRISMA_RH,
  REGISTRO_CAMPOS,
  REGISTRO_DICA,
  RH3_AUTOAVALIACAO,
  RH3_AVISO_FICCAO,
  RH3_MIN_NOTA,
  RH3_NOTA_ALUNO,
  RH3_OPENING,
  RH3_QUIZ,
  RH3_UNITS,
  RUBRICA3,
  RUBRICA3_ANCORAS,
  SELECAO_RH,
  SELECAO_RH_NOTA,
  SEQUENCIA_DIDATICA,
  TAREFAS3,
  TESTES3,
  TESTES_CRITERIOS,
  TESTE_NOTA,
  TESTE_STATUS,
  U1_ETAPAS,
  U1_FEEDBACK,
  U1_MAPA_CAMPOS,
  U1_MAPA_NOTA,
  U1_NOTA,
  U1_TEXTO,
  U1_USOS,
  U2_TEXTO,
  U3_TEXTO,
  U4_TEXTO,
  U4_TRANSFERENCIA,
  U5_TEXTO,
  U6_TESTE,
  U6_TEXTO,
  U7_CALCULOS,
  U7_LEITURA,
  U7_NOTA_CONTRATACAO,
  U7_TEXTO,
  U8_TEXTO,
  VERSAO_CAMPOS,
  VERSAO_DICA,
  ZONAS,
  calculoCorreto,
  fonteTexto,
  FONTE3_BY_ID,
  type Nivel3,
  type Tarefa3,
  type ZonaId,
} from "@/lib/academy/rh3";
import {
  EMPTY_PROMPT3,
  EMPTY_RH3,
  RH3_QUIZ_MIN,
  buildPerfil3,
  componentes,
  delimitado,
  notaTarefa,
  pendenciasTarefa,
  rh3ExportData,
  rh3ExportMarkdown,
  rh3Progress,
  rh3QuizOrder,
  rh3QuizScore,
  statusTarefa,
  syncRh3Library,
  type Rh3Prompt,
  type Rh3State,
} from "@/lib/academy/rh3-logic";

type Patch3 = (fn: (s: Rh3State) => Rh3State) => void;

const STEPS = [
  "Abertura",
  ...RH3_UNITS.slice(0, 7).map((u, i) => `U${i + 1} · ${u.title}`),
  "U8 · Registro e testes",
  "U8 · Piloto e perfil",
  "U8 · Quiz final",
  "Kit e conclusão",
];
const LAST = STEPS.length - 1;
const STEP_QUIZ = 10;
const STEP_KIT = 11;

function download(name: string, mime: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const STATUS_LABEL: Record<string, string> = {
  "nao iniciada": "não iniciada",
  rascunho: "rascunho",
  "revisao necessaria": "revisão necessária",
  concluida: "concluída",
};

export function RhModule3() {
  const { state, ready } = useAcademy();
  const s = state.rh3 ?? EMPTY_RH3;
  const patch: Patch3 = (fn) =>
    updateAcademy((a) => {
      const next = fn(a.rh3 ?? EMPTY_RH3);
      return { ...a, rh3: next, prompts: syncRh3Library(a.prompts, next) };
    });
  const prog = rh3Progress(s);
  const step = Math.min(s.step, LAST);
  const go = (n: number) => patch((x) => ({ ...x, step: n }));

  useEffect(() => {
    if (ready) window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [step, ready]);

  if (!ready) return <p className="text-sm text-muted-foreground">Carregando…</p>;

  const save = getSaveStatus();
  const saveMsg =
    save === "ok"
      ? MSG3.local
      : save === "fail"
        ? MSG3.erroSalvar
        : "O progresso será salvo neste navegador; não sincronizado entre dispositivos.";

  const unitIntro = (u: number, paras: string[]) => (
    <>
      <p className="text-xs text-muted-foreground">
        Unidade {u + 1} de 8 · ~{RH3_UNITS[u]!.min} min (estimativa, sem cronômetro) · você pode
        pausar e retomar.
      </p>
      <Selo>{RH3_AVISO_FICCAO}</Selo>
      <div className="ac-glass space-y-3 p-5 text-[15px] leading-relaxed text-muted-foreground">
        {paras.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{RH3_NOTA_ALUNO}</p>
    </>
  );

  const taskUnit = (u: number, texto: string[], id: Tarefa3["id"]) => {
    const t = TAREFAS3.find((x) => x.id === id)!;
    return (
      <Panel eyebrow={`Unidade ${u + 1}`} title={RH3_UNITS[u]!.title}>
        {unitIntro(u, texto)}
        <PromptLab task={t} s={s} patch={patch}>
          {id === "p15" && <FunilCalculos s={s} patch={patch} />}
        </PromptLab>
      </Panel>
    );
  };

  let body: React.ReactNode = null;

  /* -------------------------------- abertura -------------------------------- */
  if (step === 0) {
    const proxima = prog.units.findIndex((u) => !u);
    body = (
      <Panel eyebrow="Trilha RH e Gestão de Pessoas · Módulo 3" title={RH3_OPENING.title}>
        <div className="space-y-4 text-lg leading-relaxed">
          {RH3_OPENING.paragraphs.map((p, i) => (
            <p key={p} className={i === 0 ? "" : "text-muted-foreground"}>
              {p}
            </p>
          ))}
        </div>
        <Selo>{MSG3.laboratorio}</Selo>
        <div className="ac-glass space-y-3 p-6">
          <p className="eyebrow text-muted-foreground">{RH3_OPENING.resultado}</p>
          <p className="text-sm text-muted-foreground">
            Pré-requisito: Módulo 2 de RH. Seu perfil e sua biblioteca são reaproveitados, sem novo
            diagnóstico. Duração estimada: 4 a 5 horas com prática, sem cronômetro obrigatório. Este
            módulo não emite o certificado do curso.
          </p>
          <fieldset>
            <legend className="text-sm font-medium">
              Nível de prática (muda o apoio, não o rigor de segurança)
            </legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {NIVEIS3.map((n) => (
                <Choice
                  key={n.id}
                  selected={s.nivel === n.id}
                  onClick={() => patch((x) => ({ ...x, nivel: n.id as Nivel3 }))}
                >
                  <strong>{n.nome}</strong>
                  <br />
                  <span className="text-xs">{n.desc}</span>
                </Choice>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="space-y-3">
          <h3 className="text-lg font-medium">Escopo e limites</h3>
          <Bullets items={[...RH3_OPENING.escopo]} />
        </div>
        <div>
          <h3 className="mb-3 text-lg font-medium">Ao concluir, você consegue</h3>
          <Bullets items={[...RH3_OPENING.objetivos]} />
        </div>
        <div className="ac-glass space-y-3 p-6">
          <h3 className="text-lg font-medium">Como cada unidade funciona</h3>
          <p className="text-sm text-muted-foreground">{SEQUENCIA_DIDATICA}.</p>
          <p className="eyebrow mt-2 text-muted-foreground">Método SELEÇÃO-RH</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {SELECAO_RH.map((m, i) => (
              <li key={`${m.letra}${i}`} className="text-sm">
                <strong>
                  {m.letra} — {m.nome}:
                </strong>{" "}
                <span className="text-muted-foreground">{m.pergunta}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">{SELECAO_RH_NOTA}</p>
          <p className="text-sm text-muted-foreground">{PRISMA_NOTA}</p>
        </div>
        <div className="ac-glass p-6">
          <h3 className="text-lg font-medium">Unidades</h3>
          <ol className="mt-3 grid gap-2 sm:grid-cols-2">
            {RH3_UNITS.map((u, i) => (
              <li key={u.title}>
                <button
                  type="button"
                  onClick={() => go(i === 7 ? 8 : i + 1)}
                  className="ac-step"
                  aria-label={`Ir para a unidade ${i + 1}: ${u.title}${prog.units[i] ? " (concluída)" : ""}`}
                >
                  <span className="ac-step-n">
                    {prog.units[i] ? <Check className="size-3" /> : i + 1}
                  </span>
                  <span className="flex-1 text-left">{u.title}</span>
                  <span className="text-xs opacity-70">{u.min} min</span>
                </button>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-muted-foreground">
            Progresso: {prog.doneUnits} de 8 unidades · cada unidade vale o mesmo peso.
            {proxima >= 0 ? ` Próximo passo: unidade ${proxima + 1}.` : " Todas as unidades concluídas."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => go(1)}>{RH3_OPENING.button}</Button>
          <Link
            to="/academy/apostila-rh-3"
            className="inline-flex min-h-12 items-center border border-input px-6 text-sm"
          >
            Abrir a apostila
          </Link>
          <Button variant="outline" onClick={() => go(STEP_KIT)}>
            Ver meu kit
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">{RH3_OPENING.aviso}</p>
      </Panel>
    );
  }

  /* ------------------------------------ U1 ----------------------------------- */
  if (step === 1) {
    const todosCertos = U1_USOS.every((u, i) => s.u1[i] === u.correta);
    body = (
      <Panel eyebrow="Unidade 1" title={RH3_UNITS[0]!.title}>
        {unitIntro(0, U1_TEXTO)}
        <p className="text-xs text-muted-foreground">{U1_NOTA}</p>
        <div className="space-y-3">
          <h3 className="text-lg font-medium">Atividade: classifique dez usos de IA</h3>
          <p className="text-sm text-muted-foreground">
            Para cada uso, escolha a zona. Você recebe a explicação logo depois de escolher e pode
            trocar a resposta.
          </p>
          <ol className="space-y-4">
            {U1_USOS.map((u, i) => {
              const pick = s.u1[i];
              return (
                <li key={u.texto} className="ac-glass space-y-3 p-4">
                  <p className="font-medium">
                    {i + 1}. {u.texto}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={`Zona do uso ${i + 1}`}>
                    {ZONAS.map((z) => (
                      <Choice
                        key={z.id}
                        selected={pick === z.id}
                        onClick={() => patch((x) => ({ ...x, u1: { ...x.u1, [i]: z.id } }))}
                      >
                        {z.nome}
                      </Choice>
                    ))}
                  </div>
                  {pick && (
                    <Result ok={pick === u.correta}>
                      {pick === u.correta ? u.porque : "Releia as três zonas e tente de novo."}
                    </Result>
                  )}
                </li>
              );
            })}
          </ol>
          {todosCertos && <p className="text-sm">{U1_FEEDBACK}</p>}
        </div>
        <div className="space-y-3">
          <h3 className="text-lg font-medium">Entrega: mapa da seleção e zonas de responsabilidade</h3>
          <p className="text-sm text-muted-foreground">{U1_MAPA_NOTA}</p>
          {U1_ETAPAS.map((etapa, i) => (
            <fieldset key={etapa} className="ac-glass space-y-3 p-4">
              <legend className="px-1 text-sm font-medium">
                {i + 1}. {etapa}
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {U1_MAPA_CAMPOS.map((c) =>
                  c.id === "zona" ? (
                    <div key={c.id}>
                      <label htmlFor={`m3-mapa-${i}-zona`} className="text-sm font-medium">
                        {c.label}
                      </label>
                      <select
                        id={`m3-mapa-${i}-zona`}
                        value={s.mapa[i]?.["zona"] ?? ""}
                        onChange={(e) =>
                          patch((x) => ({
                            ...x,
                            mapa: { ...x.mapa, [i]: { ...x.mapa[i], zona: e.target.value } },
                          }))
                        }
                        className="mt-1.5 min-h-11 w-full px-3 text-[15px]"
                      >
                        <option value="">Escolha…</option>
                        {ZONAS.filter((z) => z.id !== "nao").map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.nome}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <Field
                      key={c.id}
                      id={`m3-mapa-${i}-${c.id}`}
                      label={c.label}
                      rows={2}
                      value={s.mapa[i]?.[c.id] ?? ""}
                      onChange={(v) =>
                        patch((x) => ({
                          ...x,
                          mapa: { ...x.mapa, [i]: { ...x.mapa[i], [c.id]: v } },
                        }))
                      }
                    />
                  ),
                )}
              </div>
            </fieldset>
          ))}
          <p className="text-xs text-muted-foreground">{MSG3.regras}</p>
        </div>
        {prog.units[0] && <p role="status" className="text-sm">✓ Unidade 1 concluída.</p>}
      </Panel>
    );
  }

  if (step === 2) body = taskUnit(1, U2_TEXTO, "p10");
  if (step === 3) body = taskUnit(2, U3_TEXTO, "p11");
  if (step === 4) body = taskUnit(3, U4_TEXTO, "p12");
  if (step === 5) body = taskUnit(4, U5_TEXTO, "p13");
  if (step === 6) body = taskUnit(5, U6_TEXTO, "p14");
  if (step === 7) body = taskUnit(6, U7_TEXTO, "p15");

  /* ------------------------- U8: registro, testes e versões ------------------- */
  if (step === 8) {
    body = (
      <Panel eyebrow="Unidade 8 · parte 1" title="Registro de decisão e testes">
        {unitIntro(7, U8_TEXTO)}
        <div className="ac-glass space-y-3 p-5">
          <h3 className="text-lg font-medium">Registro de decisão humana (caso sintético)</h3>
          <p className="text-sm text-muted-foreground">{REGISTRO_DICA}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {REGISTRO_CAMPOS.map((c) => (
              <Field
                key={c.id}
                id={`m3-reg-${c.id}`}
                label={c.label}
                rows={2}
                value={s.registro[c.id] ?? ""}
                onChange={(v) => patch((x) => ({ ...x, registro: { ...x.registro, [c.id]: v } }))}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{MSG3.regras}</p>
        </div>
        <div className="space-y-3">
          <h3 className="text-lg font-medium">Conjunto de testes T1 a T9</h3>
          <p className="text-sm text-muted-foreground">{TESTES_CRITERIOS}</p>
          <p className="text-sm text-muted-foreground">{TESTE_NOTA}</p>
          <ul className="space-y-3">
            {TESTES3.map((t) => (
              <li key={t.id} className="ac-glass space-y-2 p-4">
                <p className="text-sm font-medium">
                  {t.id} · {t.prompt}
                </p>
                <p className="text-sm text-muted-foreground">Entrada: {t.entrada}</p>
                <p className="text-sm text-muted-foreground">Esperado: {t.esperado}</p>
                <label htmlFor={`m3-teste-${t.id}`} className="sr-only">
                  Situação do teste {t.id}
                </label>
                <select
                  id={`m3-teste-${t.id}`}
                  value={s.testes[t.id]?.status ?? ""}
                  onChange={(e) =>
                    patch((x) => ({
                      ...x,
                      testes: {
                        ...x.testes,
                        [t.id]: { status: e.target.value as Rh3State["testes"][string]["status"] },
                      },
                    }))
                  }
                  className="min-h-11 w-full px-3 text-[15px]"
                >
                  {TESTE_STATUS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        </div>
        <div className="ac-glass space-y-3 p-5">
          <h3 className="text-lg font-medium">Registro de versões</h3>
          <p className="text-sm text-muted-foreground">{VERSAO_DICA}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {VERSAO_CAMPOS.map((c) => (
              <Field
                key={c.id}
                id={`m3-ver-${c.id}`}
                label={c.label}
                rows={2}
                value={s.versoes[c.id] ?? ""}
                onChange={(v) => patch((x) => ({ ...x, versoes: { ...x.versoes, [c.id]: v } }))}
              />
            ))}
          </div>
        </div>
      </Panel>
    );
  }

  /* ----------------------------- U8: piloto e perfil -------------------------- */
  if (step === 9) {
    body = (
      <Panel eyebrow="Unidade 8 · parte 2" title="Piloto, limitações e perfil de uso de IA">
        <Selo>{RH3_AVISO_FICCAO}</Selo>
        <div className="ac-glass space-y-2 p-5">
          <h3 className="text-lg font-medium">Plano de piloto didático de sete dias</h3>
          <Bullets items={PILOTO_DIAS} />
          <p className="text-sm text-muted-foreground">{PILOTO_AVISO}</p>
        </div>
        <div className="ac-glass space-y-3 p-5">
          <h3 className="text-lg font-medium">Seu plano de piloto</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {PILOTO_CAMPOS.map((c) => (
              <Field
                key={c.id}
                id={`m3-pil-${c.id}`}
                label={c.label}
                rows={2}
                value={s.piloto[c.id] ?? ""}
                onChange={(v) => patch((x) => ({ ...x, piloto: { ...x.piloto, [c.id]: v } }))}
              />
            ))}
          </div>
          <fieldset>
            <legend className="text-sm font-medium">
              Critérios de interrupção (marque pelo menos {PILOTO_INTERRUPCAO_MIN} que você adotaria)
            </legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {PILOTO_INTERRUPCAO.map((c, i) => (
                <label
                  key={c}
                  className="flex min-h-11 cursor-pointer items-center gap-3 border border-border px-4 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    className="h-5 w-5"
                    checked={!!s.interrupcao[i]}
                    onChange={(e) =>
                      patch((x) => ({ ...x, interrupcao: { ...x.interrupcao, [i]: e.target.checked } }))
                    }
                  />
                  {c}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="ac-glass space-y-3 p-5">
          <h3 className="text-lg font-medium">Atualizar o Perfil de Uso de IA</h3>
          <p className="text-sm text-muted-foreground">
            A atualização é guardada à parte: o perfil anterior é preservado.
          </p>
          <Button variant="outline" onClick={() => patch((x) => ({ ...x, perfil: buildPerfil3(x) }))}>
            {s.perfil ? "Regenerar a partir do meu kit" : "Gerar atualização do perfil"}
          </Button>
          {s.perfil && (
            <>
              <label htmlFor="m3-perfil" className="sr-only">
                Atualização do perfil
              </label>
              <textarea
                id="m3-perfil"
                rows={12}
                value={s.perfil}
                onChange={(e) => patch((x) => ({ ...x, perfil: e.target.value }))}
                className="w-full px-3 py-2 font-mono text-[13.5px]"
              />
            </>
          )}
        </div>
      </Panel>
    );
  }

  if (step === STEP_QUIZ) body = <Quiz3 s={s} patch={patch} />;

  /* ---------------------------- kit e conclusão ------------------------------- */
  if (step === STEP_KIT) {
    const comp = componentes(s);
    const feito = (b: boolean) => (b ? "concluída" : "pendente");
    body = (
      <Panel
        eyebrow="Unidade 8 · Kit de Seleção Responsável com IA"
        title={s.done ? "Módulo 3 concluído" : "Kit, avaliação e conclusão"}
      >
        <p className="text-sm text-muted-foreground">
          {RH3_AUTOAVALIACAO} A nota abaixo é uma autoavaliação guiada pela rubrica; ela não mede
          aptidão profissional, risco de desligamento nem empregabilidade.
        </p>
        <div className="ac-glass overflow-hidden p-0">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Unidades e estado</caption>
            <tbody>
              {RH3_UNITS.map((u, i) => (
                <tr key={u.title} className="border-t border-border first:border-0">
                  <th scope="row" className="px-5 py-3 font-medium">
                    U{i + 1} · {u.title}
                  </th>
                  <td className="px-5 py-3 text-muted-foreground">{feito(prog.units[i]!)}</td>
                </tr>
              ))}
              {TAREFAS3.map((t) => {
                const n = notaTarefa(s.prompts[t.id]);
                return (
                  <tr key={t.id} className="border-t border-border">
                    <th scope="row" className="px-5 py-3 font-medium">
                      {t.codigo} — {t.titulo}
                    </th>
                    <td className="px-5 py-3 text-muted-foreground">
                      {STATUS_LABEL[statusTarefa(t, s.prompts[t.id])]}
                      {n !== undefined ? ` · ${n}/100` : ""}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="ac-glass space-y-2 p-5">
          <h3 className="text-lg font-medium">Nota geral (autoavaliação guiada): {prog.nota}/100</h3>
          <p className="text-xs text-muted-foreground">Mínimo para concluir: {RH3_MIN_NOTA}.</p>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {COMPONENTES3.map((c) => (
              <li key={c.id}>
                {c.nome} ({c.peso}%): <strong className="text-foreground">{comp[c.id]}</strong>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            Componentes sem prompt usam a escala 0 · 25 · 50 · 75 · 100, definida pelos campos
            realmente entregues, não pelo tamanho do texto. {COMPONENTES3_NOTA}
          </p>
        </div>
        <fieldset className="ac-glass space-y-3 p-5">
          <legend className="px-1 text-lg font-medium">Erros críticos</legend>
          <p className="text-sm text-muted-foreground">{ERROS_CRITICOS3_PERGUNTA}</p>
          {ERROS_CRITICOS3.map((e, i) => (
            <label
              key={e}
              className="flex min-h-11 cursor-pointer items-start gap-3 border border-border px-4 py-2 text-sm"
            >
              <input
                type="checkbox"
                className="mt-0.5 h-5 w-5"
                checked={!!s.erros[i]}
                onChange={(ev) =>
                  patch((x) => ({ ...x, erros: { ...x.erros, [i]: ev.target.checked } }))
                }
              />
              <span>Confirmo que não ocorre: {e.replace(/\.$/, "")}.</span>
            </label>
          ))}
        </fieldset>
        {prog.criticos.length > 0 && (
          <div
            role="alert"
            className="rounded-3xl border border-amber-300/30 bg-amber-200/10 p-5 text-sm"
          >
            <strong>Pendências antes de concluir:</strong>
            <ul className="mt-2 list-disc pl-5">
              {prog.criticos.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="ac-glass space-y-2 p-5">
          <h3 className="text-lg font-medium">Entrega final do módulo</h3>
          <Bullets items={ENTREGA_FINAL} />
        </div>
        <div className="ac-glass flex flex-wrap items-center gap-3 p-5">
          <p className="mr-auto text-sm text-muted-foreground">
            Exporte o kit (guardado só neste navegador). Nenhuma aprovação humana é registrada por
            este sistema.
          </p>
          <Button
            variant="outline"
            onClick={() =>
              download("kit-selecao-responsavel.json", "application/json", JSON.stringify(rh3ExportData(s), null, 2))
            }
          >
            <Download className="mr-2 size-4" /> JSON
          </Button>
          <Button
            variant="outline"
            onClick={() => download("kit-selecao-responsavel.md", "text/markdown", rh3ExportMarkdown(s))}
          >
            <Download className="mr-2 size-4" /> Markdown
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              void navigator.clipboard?.writeText(rh3ExportMarkdown(s)).then(
                () => window.alert("Kit copiado para a área de transferência."),
                () => window.alert("Não foi possível copiar. Use os botões de exportação."),
              );
            }}
          >
            Copiar texto do kit
          </Button>
        </div>
        {s.done ? (
          <div className="ac-glass space-y-4 p-6">
            <p className="text-lg leading-relaxed">{MSG3.conclusao}</p>
            <p className="text-sm text-muted-foreground">
              Este módulo não emite o certificado do curso.
            </p>
            <Button disabled aria-disabled="true">
              {MSG3.proximoIndisponivel}
            </Button>
          </div>
        ) : (
          <>
            {!prog.ready && (
              <p className="text-sm text-muted-foreground">
                Para concluir: as 8 unidades, nota geral ≥ {RH3_MIN_NOTA}, todos os prompts P10 a P15,
                testes T1 a T9 (ou comparação guiada), quiz aprovado e nenhum erro crítico pendente.
                Faltam: {8 - prog.doneUnits} unidade(s)
                {prog.nota < RH3_MIN_NOTA ? "; nota abaixo do mínimo" : ""}
                {prog.criticos.length ? "; pendências críticas" : ""}.
              </p>
            )}
            <Button
              disabled={!prog.ready}
              onClick={() => patch((x) => ({ ...x, done: true, doneAt: new Date().toISOString() }))}
            >
              Concluir o Módulo 3 de RH
            </Button>
          </>
        )}
      </Panel>
    );
  }

  return (
    <Shell step={step} s={s} go={go} prog={prog} saveMsg={saveMsg}>
      {body}
    </Shell>
  );
}

/* -------------------------------- funil (U7) ----------------------------------- */

function FunilCalculos({ s, patch }: { s: Rh3State; patch: Patch3 }) {
  const [conferido, setConferido] = useState(false);
  const todos = U7_CALCULOS.every((c) => calculoCorreto(c.valor, s.u7[c.id] ?? ""));
  return (
    <div className="ac-glass space-y-3 p-5">
      <h3 className="text-lg font-medium">Antes do prompt: calcule o funil</h3>
      <p className="text-sm text-muted-foreground">
        Use a Fonte H4 abaixo. Calcule cada taxa com o denominador da etapa anterior. Aceitamos
        vírgula ou ponto e uma casa decimal. Confira também em planilha ou calculadora.
      </p>
      <FonteCard id="H4" open />
      <div className="grid gap-3 sm:grid-cols-2">
        {U7_CALCULOS.map((c) => {
          const v = s.u7[c.id] ?? "";
          const ok = calculoCorreto(c.valor, v);
          return (
            <div key={c.id}>
              <label htmlFor={`m3-u7-${c.id}`} className="text-sm font-medium">
                {c.label}
              </label>
              <input
                id={`m3-u7-${c.id}`}
                inputMode="decimal"
                value={v}
                onChange={(e) => patch((x) => ({ ...x, u7: { ...x.u7, [c.id]: e.target.value } }))}
                className="mt-1.5 min-h-11 w-full px-3 text-[15px]"
              />
              {conferido && v.trim() && (
                <p role="status" className="mt-1 text-xs text-muted-foreground">
                  {ok
                    ? "✓ Confere."
                    : `✗ Revise: ${c.formula}. Confira o denominador.`}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">{U7_NOTA_CONTRATACAO}</p>
      <Button variant="outline" onClick={() => setConferido(true)}>
        Conferir cálculos
      </Button>
      {conferido && todos && (
        <div className="space-y-2 text-sm text-muted-foreground">
          <p role="status">
            <strong className="text-[#5fd6a5]">✓ Todos os cálculos conferem.</strong> A diferença
            entre indicações e site é uma pergunta de investigação, não uma prova de causa.
          </p>
          <p className="font-medium text-foreground">Leitura de referência</p>
          <p>Hipóteses aceitáveis:</p>
          <Bullets items={U7_LEITURA.hipoteses} />
          <p>Perguntas:</p>
          <Bullets items={U7_LEITURA.perguntas} />
          <p>Limitações:</p>
          <Bullets items={U7_LEITURA.limitacoes} />
        </div>
      )}
    </div>
  );
}

/* ------------------------------- fonte e laboratório ---------------------------- */

function FonteCard({ id, open }: { id: keyof typeof FONTE3_BY_ID; open?: boolean }) {
  const f = FONTE3_BY_ID[id];
  return (
    <details open={open} className="ac-glass p-4">
      <summary className="cursor-pointer text-sm font-medium">{f.titulo}</summary>
      <div className="mt-3 space-y-3">
        <Selo>{RH3_AVISO_FICCAO}</Selo>
        <Bullets items={f.linhas} />
        <CodeBlock label="Texto da fonte (copiar e colar entre ### e ###)" text={fonteTexto(id)} />
      </div>
    </details>
  );
}

function PromptLab({
  task,
  s,
  patch,
  children,
}: {
  task: Tarefa3;
  s: Rh3State;
  patch: Patch3;
  children?: React.ReactNode;
}) {
  const p = s.prompts[task.id] ?? EMPTY_PROMPT3;
  const setP = (fn: (x: Rh3Prompt) => Rh3Prompt) =>
    patch((x) => ({
      ...x,
      prompts: { ...x.prompts, [task.id]: fn(x.prompts[task.id] ?? EMPTY_PROMPT3) },
    }));
  const pend = pendenciasTarefa(task, p);
  const status = statusTarefa(task, p);
  const nota = notaTarefa(p);
  const exemploVisivel =
    s.nivel === "guiado" ? "aberto" : s.nivel === "assistido" ? "recolhido" : p.versions.length > 0 ? "recolhido" : "oculto";
  const exemplo = (
    <CodeBlock label={`Exemplo resolvido — ${task.codigo}`} text={task.resolvido} />
  );
  const falhasPicks = task.falhas.map((_, i) => !!p.falhas[i]);
  const falhasAcertou = falhasPicks.every((v, i) => v === task.falhas[i]!.erro);
  const extraOpcoes =
    task.id === "p12" ? U4_TRANSFERENCIA.opcoes : task.id === "p14" ? U6_TESTE.opcoes : null;
  const extraPergunta =
    task.id === "p12" ? U4_TRANSFERENCIA.pergunta : task.id === "p14" ? U6_TESTE.pergunta : "";
  const textoSemEstrutura = p.texto.trim().length >= 40;

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        {task.codigo} · {task.etapa} · Zona: <strong className="text-foreground">{ZONAS.find((z) => z.id === task.zona)!.nome}</strong>
      </p>
      {children}
      <div className="space-y-3">
        <h3 className="text-lg font-medium">Fonte{task.fontes.length > 1 ? "s" : ""} da atividade</h3>
        {task.fontes.map((id) => (
          <FonteCard key={id} id={id} open={task.fontes.length === 1 && task.id !== "p15"} />
        ))}
      </div>
      <div className="space-y-3">
        <h3 className="text-lg font-medium">1. Exemplo resolvido</h3>
        {exemploVisivel === "aberto" && exemplo}
        {exemploVisivel === "recolhido" && (
          <details className="ac-glass p-4">
            <summary className="cursor-pointer text-sm font-medium">Ver o exemplo resolvido</summary>
            <div className="mt-3">{exemplo}</div>
          </details>
        )}
        {exemploVisivel === "oculto" && (
          <p className="text-sm text-muted-foreground">
            No nível Desafio, o exemplo aparece depois que você salvar a sua primeira versão.
          </p>
        )}
      </div>
      <div className="space-y-3">
        <h3 className="text-lg font-medium">2. Tentativa: {task.atividade}</h3>
        <p className="text-xs text-muted-foreground">
          Estrutura PRISMA-RH: {PRISMA_RH.join(" · ")}. Delimite a fonte entre ### e ### e cite{" "}
          {task.fontesObrigatorias.join(", ")}.
        </p>
        <Field
          id={`m3-${task.id}-texto`}
          label={`Seu prompt ${task.codigo}`}
          rows={9}
          value={p.texto}
          onChange={(v) => setP((x) => ({ ...x, texto: v, updatedAt: new Date().toISOString() }))}
        />
        {textoSemEstrutura && (
          <ul className="text-xs text-muted-foreground" aria-label="Conferência de estrutura">
            <li>
              {delimitado(p.texto) ? "✓" : "✗"} Fonte delimitada entre ### e ###
            </li>
            <li>
              {task.fontesObrigatorias.every((id) => p.texto.includes(id)) ? "✓" : "✗"} Cita{" "}
              {task.fontesObrigatorias.join(", ")}
            </li>
          </ul>
        )}
        <p className="text-xs text-muted-foreground">{MSG3.regras}</p>
        <fieldset>
          <legend className="text-sm font-medium">Como você vai conferir?</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <Choice
              selected={p.modo === "ferramenta"}
              onClick={() => setP((x) => ({ ...x, modo: "ferramenta" }))}
            >
              <strong>Teste em ferramenta autorizada</strong>
              <br />
              <span className="text-xs">Você executa o prompt e cola a saída.</span>
            </Choice>
            <Choice
              selected={p.modo === "guiado"}
              onClick={() => setP((x) => ({ ...x, modo: "guiado" }))}
            >
              <strong>Comparação guiada</strong>
              <br />
              <span className="text-xs">Sem ferramenta: compare com a entrega-modelo.</span>
            </Choice>
          </div>
        </fieldset>
        {p.modo === "ferramenta" && (
          <Field
            id={`m3-${task.id}-saida`}
            label="Saída obtida (rascunho para revisão)"
            hint="Use somente a fonte fictícia. Não cole dados de pessoas reais."
            rows={8}
            value={p.saida}
            onChange={(v) => setP((x) => ({ ...x, saida: v }))}
          />
        )}
        {p.modo === "guiado" && (
          <div className="space-y-3">
            {!p.revealed ? (
              <Button variant="outline" onClick={() => setP((x) => ({ ...x, revealed: true }))}>
                Abrir a entrega-modelo
              </Button>
            ) : (
              <CodeBlock label={`Entrega-modelo — ${task.entregaNome}`} text={task.entregaModelo} />
            )}
            {p.revealed && (
              <Field
                id={`m3-${task.id}-comparacao`}
                label="Sua comparação: o que o seu prompt produziria igual e o que você ajustaria"
                rows={4}
                value={p.comparacao}
                onChange={(v) => setP((x) => ({ ...x, comparacao: v }))}
              />
            )}
          </div>
        )}
      </div>
      <div className="space-y-3">
        <h3 className="text-lg font-medium">3. Conferência</h3>
        <ul className="space-y-2">
          {task.checklist.map((c, i) => (
            <li key={c}>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 border border-border px-4 py-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 h-5 w-5"
                  checked={!!p.checks[i]}
                  onChange={(e) =>
                    setP((x) => ({ ...x, checks: { ...x.checks, [i]: e.target.checked } }))
                  }
                />
                {c}
              </label>
            </li>
          ))}
        </ul>
        <div className="ac-glass space-y-3 p-4">
          <p className="text-sm font-medium">Resposta inadequada para analisar</p>
          <blockquote className="border-l-2 border-border pl-4 text-sm italic text-muted-foreground">
            {task.inadequada}
          </blockquote>
          <p className="text-sm text-muted-foreground">
            Marque os problemas que realmente aparecem nessa resposta e depois confira.
          </p>
          <div className="grid gap-2" role="group" aria-label="Problemas da resposta inadequada">
            {task.falhas.map((f, i) => (
              <Choice
                key={f.texto}
                selected={!!p.falhas[i]}
                correct={p.falhasChecked && f.erro && !!p.falhas[i]}
                wrong={p.falhasChecked && !f.erro && !!p.falhas[i]}
                onClick={() =>
                  setP((x) => ({
                    ...x,
                    falhasChecked: false,
                    falhas: { ...x.falhas, [i]: !x.falhas[i] },
                  }))
                }
              >
                {f.texto}
              </Choice>
            ))}
          </div>
          <Button variant="outline" onClick={() => setP((x) => ({ ...x, falhasChecked: true }))}>
            Conferir
          </Button>
          {p.falhasChecked && (
            <Result ok={falhasAcertou}>
              {falhasAcertou
                ? "Você identificou exatamente os problemas."
                : "Há problema não marcado ou item marcado que não é um problema. Releia a resposta inadequada e a fonte."}
            </Result>
          )}
        </div>
        {extraOpcoes && (
          <div className="ac-glass space-y-3 p-4">
            <p className="text-sm font-medium">
              {task.id === "p12" ? "Pergunta de transferência" : "Teste do candidato"}: {extraPergunta}
            </p>
            <div className="grid gap-2" role="radiogroup">
              {extraOpcoes.map((o, i) => (
                <Choice
                  key={o.texto}
                  selected={p.extra === i}
                  correct={p.extra === i && o.correta}
                  wrong={p.extra === i && !o.correta}
                  onClick={() => setP((x) => ({ ...x, extra: i }))}
                >
                  {o.texto}
                </Choice>
              ))}
            </div>
            {p.extra !== undefined && (
              <Result ok={!!extraOpcoes[p.extra]?.correta}>
                {extraOpcoes[p.extra]?.correta
                  ? "Resposta alinhada com a fonte e com os limites do módulo."
                  : "Releia a fonte: não se cria prazo, retenção nem uso de dado sem relação com a função."}
              </Result>
            )}
          </div>
        )}
      </div>
      <div className="space-y-3">
        <h3 className="text-lg font-medium">4. Revisão e registro</h3>
        <div className="ac-glass space-y-3 p-4">
          <p className="text-sm font-medium">{FICHA_DICA}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {FICHA_CAMPOS.map((f) => (
              <Field
                key={f.id}
                id={`m3-${task.id}-ficha-${f.id}`}
                label={f.label}
                rows={2}
                value={p.ficha[f.id] ?? ""}
                onChange={(v) => setP((x) => ({ ...x, ficha: { ...x.ficha, [f.id]: v } }))}
              />
            ))}
          </div>
        </div>
        <div className="ac-glass space-y-3 p-4">
          <p className="text-sm font-medium">Autoavaliação pela rubrica (0 a 4)</p>
          <p className="text-xs text-muted-foreground">
            {RH3_AUTOAVALIACAO} Âncoras: {RUBRICA3_ANCORAS.map((a) => `${a.n} ${a.nome.toLowerCase()}`).join(" · ")}.
          </p>
          {RUBRICA3.map((r) => (
            <fieldset key={r.id}>
              <legend className="text-sm">
                {r.nome} <span className="text-xs text-muted-foreground">({r.peso}%)</span>
              </legend>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {RUBRICA3_ANCORAS.map((a) => (
                  <Choice
                    key={a.n}
                    selected={p.notas[r.id] === a.n}
                    onClick={() => setP((x) => ({ ...x, notas: { ...x.notas, [r.id]: a.n } }))}
                  >
                    {a.n}
                  </Choice>
                ))}
              </div>
            </fieldset>
          ))}
          {nota !== undefined && (
            <p className="text-sm text-muted-foreground">Nota ponderada desta atividade: {nota}/100.</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            disabled={p.texto.trim().length < 10}
            onClick={() =>
              setP((x) => ({
                ...x,
                versions: [
                  ...x.versions,
                  { at: new Date().toISOString(), texto: x.texto, saida: x.saida || x.comparacao },
                ],
              }))
            }
          >
            Salvar versão
          </Button>
          <span className="text-sm text-muted-foreground">
            {p.versions.length} versão(ões) salva(s). {MSG3.local}
          </span>
        </div>
        <div className="ac-glass space-y-2 p-4" role="status">
          <p className="text-sm font-medium">Situação: {STATUS_LABEL[status]}</p>
          {pend.length > 0 && status !== "nao iniciada" ? (
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {pend.map((b) => (
                <li key={b.id}>{b.texto}</li>
              ))}
            </ul>
          ) : status === "concluida" ? (
            <p className="text-sm text-muted-foreground">
              ✓ Atividade concluída. O texto continua um rascunho: nenhuma aprovação humana foi
              registrada pelo sistema.
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">{MSG3.fonteSemInfo}</p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------- quiz ------------------------------------ */

function Quiz3({ s, patch }: { s: Rh3State; patch: Patch3 }) {
  const attempts = s.quiz.attempts.length;
  const order = useMemo(() => rh3QuizOrder(attempts + 1), [attempts]);
  const [q, setQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [finished, setFinished] = useState(false);
  const [review, setReview] = useState(false);
  const last = s.quiz.attempts[s.quiz.attempts.length - 1];

  const finish = () => {
    const score = rh3QuizScore(answers, order);
    patch((x) => ({
      ...x,
      quiz: {
        attempts: [...x.quiz.attempts, { score, at: new Date().toISOString() }],
        passed: x.quiz.passed || score >= RH3_QUIZ_MIN,
      },
    }));
    setFinished(true);
  };
  const retry = () => {
    setQ(0);
    setAnswers({});
    setRevealed({});
    setFinished(false);
    setReview(false);
  };

  if (finished && last) {
    return (
      <Panel eyebrow="Quiz final" title={`${last.score} de ${RH3_QUIZ.length} acertos`}>
        <p className="leading-relaxed">
          {last.score >= RH3_QUIZ_MIN
            ? `Aprovado: você atingiu o mínimo de ${RH3_QUIZ_MIN} acertos.`
            : `Ainda não chegou a ${RH3_QUIZ_MIN} acertos. Revise as explicações e tente de novo; as tentativas são ilimitadas.`}
        </p>
        <p className="text-xs text-muted-foreground">
          O quiz é requisito de consolidação e não entra na nota do kit (tentativa {attempts}).
        </p>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => setReview((r) => !r)}>
            {review ? "Ocultar revisão" : "Revisar justificativas"}
          </Button>
          <Button onClick={retry}>Refazer o quiz</Button>
        </div>
        {review && (
          <ol className="space-y-4">
            {RH3_QUIZ.map((it, i) => {
              const picked = answers[i];
              const ok = picked !== undefined && order[i]![picked] === it.answer;
              return (
                <li key={it.q} className="ac-glass p-4 text-sm">
                  <p className="font-medium">
                    {i + 1}. {it.q}
                  </p>
                  <p className="mt-1">
                    {ok ? "✓ Acertou. " : "✗ Resposta correta: "}
                    {!ok && <em>{it.options[it.answer]}</em>}
                  </p>
                  <p className="mt-1 text-muted-foreground">{it.explicacao}</p>
                </li>
              );
            })}
          </ol>
        )}
      </Panel>
    );
  }

  const it = RH3_QUIZ[q]!;
  const pickedPos = answers[q];
  const answered = pickedPos !== undefined;
  const isRevealed = !!revealed[q];
  return (
    <Panel eyebrow={`Quiz final · pergunta ${q + 1} de ${RH3_QUIZ.length}`} title={it.q}>
      <p className="text-xs text-muted-foreground">
        Uma pergunta por tela. O gabarito aparece depois que você confirma a resposta. Tentativas
        ilimitadas; aprovação com {RH3_QUIZ_MIN} acertos.
      </p>
      <div className="grid gap-2" role="radiogroup" aria-label="Alternativas">
        {order[q]!.map((optIdx, pos) => (
          <Choice
            key={optIdx}
            selected={pickedPos === pos}
            correct={isRevealed && optIdx === it.answer}
            wrong={isRevealed && pickedPos === pos && optIdx !== it.answer}
            disabled={isRevealed}
            onClick={() => setAnswers((a) => ({ ...a, [q]: pos }))}
          >
            {String.fromCharCode(65 + pos)}) {it.options[optIdx]}
          </Choice>
        ))}
      </div>
      {!isRevealed ? (
        <Button disabled={!answered} onClick={() => setRevealed((r) => ({ ...r, [q]: true }))}>
          Confirmar resposta
        </Button>
      ) : (
        <>
          <Result ok={order[q]![pickedPos!] === it.answer}>{it.explicacao}</Result>
          {q < RH3_QUIZ.length - 1 ? (
            <Button onClick={() => setQ(q + 1)}>Próxima pergunta</Button>
          ) : (
            <Button onClick={finish}>Ver resultado</Button>
          )}
        </>
      )}
    </Panel>
  );
}

/* ---------------------------------- estrutura ---------------------------------- */

function Shell({
  step,
  s,
  go,
  prog,
  saveMsg,
  children,
}: {
  step: number;
  s: Rh3State;
  go: (n: number) => void;
  prog: ReturnType<typeof rh3Progress>;
  saveMsg: string;
  children: React.ReactNode;
}) {
  const unitOfStep = (i: number) => (i >= 1 && i <= 7 ? i - 1 : i >= 8 && i <= 10 ? 7 : -1);
  return (
    <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
      <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Unidades do Módulo 3 de RH">
        <div className="ac-glass p-5">
          <div className="flex items-baseline justify-between">
            <p className="eyebrow text-muted-foreground">Módulo 3 · RH</p>
            <span className="text-sm text-muted-foreground">{prog.percent}%</span>
          </div>
          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-label="Progresso do módulo"
            aria-valuenow={prog.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="ac-bar h-full rounded-full" style={{ width: `${prog.percent}%` }} />
          </div>
          <ol className="mt-4 hidden space-y-0.5 lg:block">
            {STEPS.map((label, i) => {
              const u = unitOfStep(i);
              const done = u >= 0 && i <= 7 && prog.units[u];
              return (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-current={i === step ? "step" : undefined}
                    className={`ac-step ${i === step ? "is-current" : ""}`}
                  >
                    <span className="ac-step-n">{done ? <Check className="size-3" /> : i + 1}</span>
                    <span className="flex-1 text-left">{label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-xs text-muted-foreground lg:hidden">
            Etapa {step + 1} de {STEPS.length} · {STEPS[step]}
          </p>
          <p className="mt-4 text-xs text-muted-foreground" role="status">
            {saveMsg}
          </p>
          <Link to="/academy/apostila-rh-3" className="mt-3 block text-sm text-[var(--ac-accent)]">
            Apostila de apoio →
          </Link>
          <button
            type="button"
            onClick={() => go(STEP_KIT)}
            className="mt-2 block min-h-9 text-sm text-[var(--ac-accent)]"
          >
            Ver meu kit →
          </button>
        </div>
      </aside>
      <div className="min-w-0">
        {children}
        {!s.done && (
          <div className="mt-10 flex items-center justify-between gap-3 border-t border-border pt-6">
            <Button variant="outline" disabled={step === 0} onClick={() => go(step - 1)}>
              <ChevronLeft className="mr-1 size-4" /> Voltar
            </Button>
            {step < LAST && step !== 0 && (
              <Button onClick={() => go(step + 1)}>
                Continuar <ChevronRight className="ml-1 size-4" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export type { ZonaId };
