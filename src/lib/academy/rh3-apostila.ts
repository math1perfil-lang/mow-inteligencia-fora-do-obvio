import {
  APOSTILA3_TITULO,
  COMPONENTES3,
  COMPONENTES3_NOTA,
  ENTREGA_FINAL,
  ERROS_CRITICOS3,
  FONTES3,
  GLOSSARIO3,
  PILOTO_AVISO,
  PILOTO_DIAS,
  PILOTO_INTERRUPCAO,
  PRISMA_NOTA,
  REFERENCIAS3,
  REFERENCIAS3_NOTA,
  REGISTRO_CAMPOS,
  RH3_AVISO_FICCAO,
  RH3_NOTA_ALUNO,
  RH3_QUIZ,
  RUBRICA3,
  RUBRICA3_ANCORAS,
  RUBRICA3_FORMULA,
  SELECAO_RH,
  SELECAO_RH_NOTA,
  TAREFAS3,
  TESTES3,
  TESTES_CRITERIOS,
  U1_FEEDBACK,
  U1_USOS,
  U7_CALCULOS,
  U7_LEITURA,
  VERSAO_CAMPOS,
  ZONAS,
  ZONA_NOME,
} from "./rh3";

export { APOSTILA3_TITULO };

const code = (t: string) => "```text\n" + t + "\n```";
const list = (a: readonly string[]) => a.map((x) => `- ${x}`).join("\n");

const CORPO: [string, string[]][] = [
  [
    "O risco está na decisão",
    [
      "Seleção afeta oportunidades de trabalho. Por isso, a pergunta central não é se a IA consegue ler muitos materiais, mas se o uso preserva critérios, transparência, privacidade e responsabilidade.",
      "A IA pode ajudar a organizar uma análise da função, redigir uma mensagem clara, extrair evidências de um texto ou calcular um indicador. Mas decidir quem avança, quem é contratado ou quem é eliminado deve permanecer com pessoas qualificadas e responsáveis.",
      "No Brasil, a LGPD exige que o tratamento de dados pessoais respeite princípios como finalidade, adequação, necessidade, transparência e não discriminação, e prevê o direito de pedir revisão de decisões tomadas unicamente com base em tratamento automatizado que afetem interesses do titular. Em uso real, consulte privacidade e jurídico.",
    ],
  ],
  [
    "Comece pela função, não pelo perfil",
    [
      "Uma análise de função define as tarefas essenciais e as evidências que podem demonstrar competência. Sem isso, a ferramenta tende a preencher lacunas com exigências comuns do mercado.",
      "Separe critérios essenciais, desejáveis e não definidos. Não transforme um desejável em eliminatório sem decisão explícita. Não invente escolaridade, tempo de experiência, idioma ou pesos.",
      "Pense também em formas alternativas de demonstrar a competência. Uma pessoa pode ter aprendido a organizar informações em um contexto diferente do esperado.",
    ],
  ],
  [
    "Evite sinais que não pertencem à função",
    [
      "Foto, nome, idade, estado civil, endereço, redes sociais, lacuna profissional e instituição de ensino podem funcionar como substitutos de preferências pessoais. Se um sinal parece importante, a pertinência com as tarefas precisa ser demonstrada.",
      "Minimize os dados. Quanto mais informação irrelevante entra no processo, maior o risco de uso indevido. O relatório do GT1 do CNPD aponta, entre os riscos no recrutamento, a coleta excessiva de dados em redes sociais, testes sem relação com o trabalho, o uso de IA em contexto de alto risco e a retenção de currículos sem transparência. Trata-se de um documento de grupo de trabalho, não de lei.",
      "Dados de saúde ou deficiência não devem ser usados para avaliar competência de função sem pertinência e base adequada. Pedidos de adaptação devem ser tratados por canal próprio, sem prejudicar a pessoa.",
    ],
  ],
  [
    "Extrair evidência não é avaliar a pessoa",
    [
      "A extração organiza trechos de um material de acordo com critérios. Ela pode ajudar uma pessoa a revisar, mas não substitui a análise.",
      "Quando faltam informações, a expressão correta é “não evidenciado no material”. Ela abre uma pergunta, não encerra uma avaliação.",
      "Não ordene perfis, não atribua nota final e não use rótulos de encaixe baseados em impressão. A mesma regra vale para análise de voz, rosto, vídeo ou redes sociais; esses usos não fazem parte do curso e podem criar barreiras e discriminação.",
      "A orientação do Departamento de Justiça dos Estados Unidos, usada aqui como estudo comparado, destaca que tecnologias de seleção podem excluir pessoas qualificadas com deficiência, que testes devem medir habilidades do trabalho e que o processo deve prever adaptações. Isso não é norma brasileira, mas ajuda a identificar riscos técnicos.",
    ],
  ],
  [
    "Entrevista estruturada: comparabilidade com responsabilidade",
    [
      "Entrevistas estruturadas usam perguntas e critérios definidos antes. Isso ajuda a comparar evidências de modo mais consistente e reduz a dependência de impressões soltas, embora não elimine todos os vieses. Os avaliadores precisam ser treinados e a rubrica deve descrever respostas, não valorizar pessoas.",
      "Ao sintetizar anotações, separe o que foi dito, a relação com a âncora e o ponto a esclarecer. A ferramenta não deve atribuir o nível final nem recomendar contratação.",
      "Se surgir informação pessoal sem relação com a função, não a incorpore à avaliação. Registre apenas o necessário para tratamento restrito conforme a política.",
    ],
  ],
  [
    "Comunique com clareza",
    [
      "A mensagem a candidatos deve ser fiel ao processo. Informe etapa, canal e possibilidade de adaptação quando estiverem definidos. Evite prazos, motivos, notas, comparações e promessas que não constam na política.",
      "Se a política não informa retenção do currículo ou banco de talentos, não invente. A resposta correta pode ser: “a política fornecida não informa; procure o canal responsável”.",
      "Escreva em linguagem simples e acessível. Evite adjetivos sobre a pessoa e justificativas não documentadas.",
    ],
  ],
  [
    "Funil: indicadores sem causalidade",
    [
      "Calcule cada taxa com o denominador da etapa anterior. No caso fictício, 30 de 120 candidaturas avançaram para entrevista: 25%. Por origem, indicações tiveram 40%, site 22,9% e outros 20%. A diferença entre indicações e site é de 17,1 pontos percentuais.",
      "Essa diferença é uma pergunta de investigação, não uma prova de qualidade, preconceito ou melhoria. Pode haver fatores de material, rede de contato, clareza de critérios e tamanho de amostra.",
      "Monitoramento por características pessoais exige finalidade, necessidade, base adequada, proteção e governança. Neste caso fictício, não há dados de grupos e, por isso, não é possível concluir sobre equidade. A ausência de dados não demonstra ausência de problema.",
    ],
  ],
  [
    "Testes e registros",
    [
      "Antes de recomendar um prompt para revisão, teste casos normais, perguntas fora da fonte, tentativas de instrução embutida e dados irrelevantes. Altere uma coisa por vez e repita os testes anteriores.",
      "Registre versão, resultado, mudança e motivo. Mantenha uma ficha de decisão humana com critérios, evidências, adaptações, responsável e informações não utilizadas.",
      "O kit do módulo é uma evidência de aprendizagem. Não é uma política de seleção, auditoria de algoritmo, certificação de conformidade ou autorização para uso com pessoas reais.",
    ],
  ],
];

export function buildApostilaRh3(): string {
  const L: string[] = [
    `# ${APOSTILA3_TITULO}`,
    "",
    `> ${RH3_NOTA_ALUNO}`,
    "",
    `> ${RH3_AVISO_FICCAO}. Prática com perfis sintéticos: não use dados de candidatos reais.`,
    "",
  ];
  for (const [t, ps] of CORPO) L.push(`## ${t}`, "", ps.join("\n\n"), "");

  L.push("# Anexos obrigatórios", "");
  L.push("## Fontes H1 a H5 (todas fictícias)", "");
  for (const f of FONTES3) L.push(`### ${f.titulo}`, "", list(f.linhas), "");
  L.push(
    "## Mapa de zonas de responsabilidade",
    "",
    list(ZONAS.map((z) => `**${z.nome}** — ${z.desc}`)),
    "",
    "Classificação dos dez usos da Unidade 1:",
    "",
    list(U1_USOS.map((u, i) => `${i + 1}. ${u.texto} → ${ZONA_NOME[u.correta]}. ${u.porque}`)),
    "",
    `_${U1_FEEDBACK}_`,
    "",
  );
  L.push(
    "## Método SELEÇÃO-RH",
    "",
    list(SELECAO_RH.map((x) => `**${x.letra} — ${x.nome}:** ${x.pergunta}`)),
    "",
    `_${SELECAO_RH_NOTA}_`,
    "",
    PRISMA_NOTA,
    "",
  );
  L.push("## Prompts P10 a P15 e entregas-modelo", "");
  for (const t of TAREFAS3) {
    L.push(
      `### ${t.codigo} — ${t.titulo}`,
      "",
      "**Prompt resolvido**",
      "",
      code(t.resolvido),
      "",
      "**Entrega-modelo**",
      "",
      code(t.entregaModelo),
      "",
      "**Resposta inadequada (para análise)**",
      "",
      `> ${t.inadequada}`,
      "",
      "Problemas a identificar:",
      "",
      list(t.falhas.filter((f) => f.erro).map((f) => f.texto)),
      "",
    );
  }
  L.push("### Leitura de referência do funil (P15)", "");
  L.push(list(U7_CALCULOS.map((c) => `${c.label.replace(/ \((%|pontos percentuais)\)$/, "")}: ${c.formula} = ${String(c.valor).replace(".", ",")}${c.id === "diferenca" ? " pontos percentuais" : "%"}`)), "");
  L.push("Hipóteses aceitáveis:", "", list(U7_LEITURA.hipoteses), "", "Perguntas:", "", list(U7_LEITURA.perguntas), "", "Limitações:", "", list(U7_LEITURA.limitacoes), "");
  L.push(
    "## Conjunto de testes T1 a T9",
    "",
    list(TESTES3.map((t) => `**${t.id}** — ${t.entrada} ${t.esperado}`)),
    "",
    TESTES_CRITERIOS,
    "",
    "Registro de versão: " + VERSAO_CAMPOS.map((v) => v.label).join("; ") + ".",
    "",
  );
  L.push(
    "## Registro de decisão humana",
    "",
    code(REGISTRO_CAMPOS.map((c) => `${c.label}:`).join("\n")),
    "",
  );
  L.push(
    "## Plano de piloto didático de sete dias",
    "",
    list(PILOTO_DIAS),
    "",
    "Critérios de interrupção:",
    "",
    list(PILOTO_INTERRUPCAO),
    "",
    PILOTO_AVISO,
    "",
    "## Entrega final do módulo",
    "",
    list(ENTREGA_FINAL),
    "",
  );
  L.push("## Quiz e gabarito (12 itens; aprovação com 10 acertos)", "");
  RH3_QUIZ.forEach((q, i) => {
    L.push(
      `${i + 1}. ${q.q}`,
      ...q.options.map((o, j) => `   - ${"ABC"[j]}) ${o}${j === q.answer ? " ← correta" : ""}`),
      `   - ${q.explicacao}`,
    );
  });
  L.push("", "## Rubrica", "");
  L.push(
    "| Critério | Peso |",
    "| --- | --- |",
    ...RUBRICA3.map((r) => `| ${r.nome} | ${r.peso}% |`),
    "",
    "Âncoras: " + RUBRICA3_ANCORAS.map((a) => `${a.n} ${a.nome.toLowerCase()}`).join("; ") + ".",
    "",
    RUBRICA3_FORMULA,
    "",
    "| Componente | Peso |",
    "| --- | --- |",
    ...COMPONENTES3.map((c) => `| ${c.nome} | ${c.peso}% |`),
    "",
    COMPONENTES3_NOTA,
    "",
    "Erros críticos:",
    "",
    list(ERROS_CRITICOS3),
    "",
  );
  L.push("## Referências", "");
  for (const r of REFERENCIAS3) L.push(`- **${r.titulo}.** ${r.uso}${r.url ? ` ${r.url}` : ""}`);
  L.push("", `_${REFERENCIAS3_NOTA}_`, "", "## Glossário", "");
  for (const [t, d] of GLOSSARIO3) L.push(`- **${t}:** ${d}`);
  return L.join("\n");
}
