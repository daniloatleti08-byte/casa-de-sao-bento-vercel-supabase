# Relatório de release — beta fechada

Preencher uma cópia deste documento para cada candidato. Não registre tokens,
telefones, intenções, orações pessoais ou URLs assinadas.

## Identificação

- versão/commit:
- data:
- responsável:
- ambiente:
- deployment:
- projeto Supabase:
- identificador do backup anterior:

## Evidência automatizada

| Verificação | Resultado | Evidência |
|---|---|---|
| `npm run typecheck` | pendente | |
| `npm run lint` | pendente | |
| `npm test` | pendente | |
| `npm run build` | pendente | |
| `npm run smoke` | pendente | |
| `npm run smoke:api` | pendente | |
| CI do commit | pendente | |

## Gate 1 — build e migrations

- [ ] pipeline verde no mesmo commit implantado;
- [ ] migrations aplicadas em ordem;
- [ ] nenhuma migration aplicada foi reescrita;
- [ ] nenhuma credencial apareceu no artefato/log;
- [ ] diff e backup foram registrados.

## Gate 2 — segurança e cobrança

- [ ] matriz anônimo/gratuito/trial/ativo/expirado/cancelado/reembolsado/
      chargeback/admin;
- [ ] Storage Premium sem leitura direta;
- [ ] retry de evento falho;
- [ ] evento fora de ordem não regride estado;
- [ ] cancelamento externo confirmado antes da exclusão;
- [ ] limites 429 e reset verificados;
- [ ] PDF, áudio e Vimeo testados no navegador.

## Gate 3 — jornada

- [ ] onboarding retomável;
- [ ] Caminho gratuito antes do paywall;
- [ ] salvar etapa, fechar e retomar;
- [ ] pausa/retomada em outro aparelho;
- [ ] clique duplo não duplica conclusão;
- [ ] dois Caminhos completos e consecutivos;
- [ ] Home, Hoje, Caminhos e Progresso coerentes;
- [ ] Regra de Vida criada, editada, pausada e retomada;
- [ ] favorito, intenção e progresso de conteúdo verificados.

## Gate 4 — experiência

- [ ] 320 px;
- [ ] 390 px;
- [ ] 430 px;
- [ ] desktop;
- [ ] zoom de 200%;
- [ ] somente teclado;
- [ ] leitor de tela;
- [ ] Claustro, Vigília e Sistema;
- [ ] movimento reduzido;
- [ ] landing confere com o produto implantado.

## Gate 5 — pessoas e operação

- [ ] três Caminhos aprovados pastoral/editorialmente;
- [ ] direitos de textos e mídias comprovados;
- [ ] jurídico aprovou Termos, Privacidade e Cancelamento;
- [ ] Cakto/n8n homologados;
- [ ] backup restaurado em ambiente novo;
- [ ] alertas testados;
- [ ] canal e responsável de suporte definidos;
- [ ] zero P0 e zero P1 no núcleo, privacidade e cobrança.

## Incidentes e pendências

| Prioridade | Descrição | Responsável | Prazo | Decisão |
|---|---|---|---|---|
| | | | | |

## Decisão

- [ ] aprovado para beta fechada;
- [ ] reprovado;
- [ ] nova rodada necessária.

Justificativa:
