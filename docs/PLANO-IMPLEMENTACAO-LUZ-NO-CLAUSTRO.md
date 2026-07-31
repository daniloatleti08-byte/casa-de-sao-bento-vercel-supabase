# Plano de implementação — Casa de São Bento

## Direção “Luz no Claustro”

**Data:** 30 de julho de 2026  
**Objetivo:** levar o produto da alpha atual a uma beta fechada segura e, depois, a uma experiência de oração tão clara e agradável quanto o Capela, com identidade beneditina própria.  
**Direção visual:** preto como silêncio, marfim como pergaminho e dourado como luz.

Documentos relacionados:

- [Auditoria geral do projeto](./AUDITORIA-GERAL-PROJETO-2026-07-30.md)
- [Spec de Produto — Casa de São Bento](./SPEC-PRODUTO-CASA-DE-SAO-BENTO.md)

Referências públicas analisadas:

- [Página oficial do Capela](https://bibliotecacatolica.com.br/capela/)
- [Capela na App Store](https://apps.apple.com/br/app/capela/id6741879870)
- [Apresentação oficial do app](https://bibliotecacatolica.com.br/blog/capela/capela-app/)

---

## 1. Decisão de produto

É possível aproximar a Casa de São Bento do padrão de qualidade do Capela sem criar um clone.

Devemos absorver:

- foco no hábito diário;
- navegação curta;
- uma home limpa;
- plano espiritual executável;
- conteúdo guiado por dias;
- biblioteca organizada;
- leitura contemplativa;
- personalização;
- continuidade e progresso discretos.

Devemos criar de forma própria:

- marca;
- paleta;
- ícones;
- ilustrações;
- fotografias;
- nomes;
- textos;
- componentes;
- composição das telas;
- microinterações;
- estrutura editorial.

### Diferencial central da Casa de São Bento

O Capela trabalha a ideia de uma capela pessoal e de um Plano de Vida. A Casa de São Bento deve se diferenciar por:

- **Regra de Vida beneditina**;
- **Caminhos de sete dias**;
- *Ora et Labora*;
- silêncio e constância;
- Lectio Divina;
- estabilidade;
- progresso acolhedor, sem culpa ou competição.

---

## 2. Objetivo do próximo marco

> Entregar uma beta fechada segura em que uma pessoa consegue criar conta, concluir o onboarding, receber um Caminho adequado, configurar uma Regra de Vida essencial, rezar durante sete dias, retomar uma oração interrompida, avançar para o próximo Caminho e assinar ou cancelar sem acesso indevido, cobrança errada ou progresso inconsistente.

### Jornada que precisa funcionar

```mermaid
flowchart LR
    A["Criar conta"] --> B["Onboarding"]
    B --> C["Recomendação explicada"]
    C --> D["Regra de Vida essencial"]
    D --> E["Caminho gratuito"]
    E --> F["Oração de hoje"]
    F --> G["Salvar e retomar"]
    G --> H["Concluir 7 dias"]
    H --> I["Próximo Caminho"]
    I --> J["Premium contextual"]
    J --> K["Assinar ou continuar grátis"]
```

### Teste definitivo do núcleo

Um usuário novo deve conseguir completar **dois Caminhos consecutivos**, em mais de um dispositivo, sem receber novamente um Caminho concluído e sem perder sua etapa ou seu histórico.

---

## 3. Modelo gratuito recomendado

O site oficial do Capela apresenta atualmente o produto como gratuito. A Casa de São Bento já possui arquitetura de trial e assinatura. Para preservar o modelo atual sem tornar a experiência hostil, este plano assume um modelo **gratuito no núcleo e Premium na profundidade**.

### Gratuito

- cadastro e onboarding;
- Regra de Vida essencial;
- oração de hoje;
- pelo menos um Caminho completo;
- pequena seleção da Biblioteca;
- intenções;
- favoritos;
- progresso básico;
- continuidade para outro conteúdo gratuito quando disponível.

### Premium

- catálogo completo de Caminhos;
- modelos avançados de Regra de Vida;
- áudios, vídeos e e-books;
- séries e coleções;
- filtros e recomendações avançadas;
- downloads selecionados;
- recursos editoriais futuros devidamente licenciados.

### Regra do paywall

- nunca interromper uma oração iniciada;
- nunca bloquear conteúdo marcado como gratuito;
- aparecer ao tentar iniciar um recurso Premium;
- explicar claramente o que será desbloqueado;
- permitir fechar e continuar no plano gratuito;
- manter cancelamento e situação da assinatura visíveis.

Se a decisão comercial mudar para um produto totalmente gratuito, a jornada e o design permanecem válidos; apenas a camada de assinatura pode ser retirada.

---

## 4. Arquitetura de informação desejada

### Navegação móvel

Recomendação de cinco destinos funcionais:

1. **Início**
2. **Caminhos**
3. **Hoje**
4. **Regra**
5. **Biblioteca**

“Hoje” deve ocupar a posição central e receber tratamento visual especial. Perfil e Configurações passam a ser acessados pelo avatar no cabeçalho.

### Navegação desktop

- sidebar obsidiana;
- os mesmos cinco destinos;
- Perfil, Intenções, Favoritos, Progresso, Configurações e Ajuda em uma seção secundária;
- conteúdo principal em marfim;
- item ativo em dourado com texto preto ou marfim, conforme o fundo.

### Princípio de hierarquia

A Home deve responder, nesta ordem:

1. O que devo rezar hoje?
2. Em que dia do meu Caminho estou?
3. Como está minha Regra de Vida?
4. O que posso descobrir depois?

Favoritos, promoções e conteúdos secundários não devem competir com a oração principal.

---

## 5. Sistema visual “Luz no Claustro”

### Conceito

- **Preto:** silêncio, recolhimento, vigília.
- **Marfim:** leitura, pergaminho, acolhimento.
- **Dourado:** luz, presença, progresso e ação.
- **Branco puro:** superfícies elevadas e contraste pontual.

O resultado deve parecer sagrado e contemporâneo, sem estética de cassino, joalheria ou produto corporativo.

### Paleta

| Token | Valor | Uso |
|---|---:|---|
| Claustro | `#F7F2E7` | fundo claro principal |
| Pergaminho | `#FFFCF6` | cards e áreas de leitura |
| Branco elevado | `#FFFFFF` | superfícies pontuais |
| Obsidiana | `#0A0A08` | fundo escuro e navegação |
| Vigília | `#161512` | cards no modo escuro |
| Pedra escura | `#22201B` | superfície elevada escura |
| Tinta | `#1C1A16` | texto principal no modo claro |
| Texto secundário claro | `#6F695E` | texto auxiliar em fundo claro |
| Texto secundário escuro | `#B9AF9C` | texto auxiliar em fundo escuro |
| Ouro de leitura | `#765B20` | texto, link e foco em fundo claro |
| Ouro de luz | `#D5B46B` | texto e ícone em fundo preto |
| Ouro de ação | `#C5A052` | preenchimento de botão com texto preto |
| Borda clara | `#D9CEB8` | divisórias e molduras claras |
| Borda escura | `#3A362E` | divisórias e molduras escuras |
| Sucesso claro | `#2F6B4F` | confirmação e conclusão |
| Erro claro | `#A33E37` | alerta e ação destrutiva |

### Regras de contraste

- `#D5B46B` pode ser usado sobre preto, com contraste aproximado de 9,97:1.
- `#765B20` pode ser usado sobre marfim, com contraste aproximado de 5,72:1.
- `#C5A052` funciona como fundo de botão com texto preto, com contraste aproximado de 8,04:1.
- o ouro de ação não deve ser usado como texto pequeno em fundo claro;
- nenhum estado deve depender apenas de cor.

### Temas

#### Modo Claustro

- fundo marfim;
- cards em pergaminho e branco;
- texto tinta;
- navegação preta;
- ouro escuro para links e foco.

#### Modo Vigília

- fundo obsidiana;
- cards em carvão;
- texto marfim;
- ouro claro para ação, foco e progresso.

#### Sistema

Usa a preferência do dispositivo e permite alteração manual em Configurações.

### Tipografia

- **Marca e títulos:** Cormorant Garamond 600.
- **Interface:** DM Sans 400–600.
- **Textos longos de oração:** Literata, opcional e carregada apenas no leitor.
- **Oração:** 20–22 px, altura de linha entre 1,65 e 1,75.
- **Corpo da interface:** mínimo de 16 px.
- **Texto auxiliar:** mínimo de 14 px.
- textos de 10 px ficam restritos a ornamentos não essenciais.

A combinação atual de Cormorant Garamond e DM Sans pode ser mantida.

### Componentes

- raios de 16 ou 20 px;
- arco contemplativo apenas em cards especiais;
- linhas finas douradas;
- cruzes discretas;
- círculos concêntricos e halos;
- sombras mínimas;
- espaço em branco generoso;
- alvos de toque com no mínimo 44 × 44 px;
- botão principal claro: preto com marfim;
- botão principal escuro: dourado com preto;
- botão secundário: transparente com borda acessível.

### Movimento

- interações comuns: 160–200 ms;
- troca de etapa: fade com deslocamento de 8 px em 280 ms;
- conclusão: halo dourado suave executado uma única vez;
- sem parallax ou animação decorativa permanente;
- respeitar `prefers-reduced-motion`.

### Direção de arte

Usar ativos originais e licenciados:

- gravuras monocromáticas;
- claustros;
- arcos e janelas;
- velas;
- luz natural;
- texturas discretas de papel;
- geometria beneditina;
- ilustração linear de São Bento;
- fotografia dessaturada.

Não usar imagens, screenshots, ícones, SVGs ou composição visual do Capela.

---

## 6. Desenho das telas principais

### 6.1. Início

#### Estrutura

1. saudação curta e data;
2. card protagonista “Seu momento de hoje”;
3. progresso de sete dias;
4. Regra de Vida de hoje;
5. no máximo duas recomendações;
6. acesso discreto a intenções e progresso.

#### Visual

- fundo marfim;
- card principal obsidiana com arco e halo dourado;
- CTA dourado “Continuar oração”;
- menos cards simultâneos;
- nenhum carrossel promocional antes da prática do dia.

#### Aceite

- Dashboard e player exibem o mesmo Caminho, dia e estado;
- conteúdo gratuito aparece sem assinatura;
- conclusão reflete imediatamente na Home;
- sem paywall intrusivo.

### 6.2. Momento de oração

#### Estrutura

1. cabeçalho mínimo com fechar, etapa e controles;
2. indicador de progresso;
3. conteúdo central;
4. controles anterior/próximo;
5. conclusão;
6. opção de fonte e tema.

#### Visual

- experiência sem sidebar ou barra inferior;
- modo Vigília como opção principal;
- texto em marfim;
- ouro apenas em progresso, foco e CTA;
- largura de leitura controlada;
- nenhuma promoção durante a oração.

#### Funcionalidade

- salvar automaticamente a etapa;
- retomar após fechar, atualizar ou trocar de aparelho;
- integrar intenção existente ou criar uma intenção;
- carregar texto, áudio e outros recursos permitidos;
- conclusão idempotente;
- estado offline/erro claro e recuperável.

### 6.3. Caminhos

#### Estrutura

- Caminho atual;
- recomendados para você;
- disponíveis;
- concluídos;
- filtros por necessidade, duração e prática;
- detalhe do Caminho.

#### Card

- capa autoral;
- título e propósito;
- sete dias;
- duração diária;
- gratuito ou Premium;
- estado atual, concluído ou disponível;
- motivo da recomendação.

#### Aceite

- card sempre é clicável;
- detalhe permite iniciar;
- usuário não recebe novamente Caminho concluído;
- Caminho ativo pode ser pausado e retomado;
- apenas uma versão editorial acompanha o usuário até o final.

### 6.4. Regra de Vida

#### Estrutura

- manhã;
- meio do dia;
- noite;
- práticas recorrentes;
- horários;
- lembretes;
- duração total;
- editar, pausar e retomar.

#### Versão essencial da beta

- um horário preferido;
- uma duração;
- um Caminho ativo;
- até três práticas;
- status ativo/pausado;
- resumo da prática de hoje.

#### Aceite

- dados persistidos em entidade própria;
- onboarding pode criar a primeira regra;
- alterações refletem na Home;
- usuário entende o motivo da recomendação.

### 6.5. Biblioteca

#### Estrutura

- busca proeminente;
- categorias horizontais;
- filtros;
- conteúdos recomendados;
- favoritos;
- continuar de onde parou;
- detalhe editorial.

#### Tipos

- oração;
- leitura;
- áudio;
- vídeo;
- e-book;
- Caminho;
- coleção futura.

#### Aceite da beta

- busca sem depender de acento;
- filtro por tipo e tema;
- card identifica gratuito/Premium;
- favoritar e remover favorito;
- fonte, autoria e revisão visíveis;
- conteúdo bloqueado não vaza URL ou caminho do Storage.

### 6.6. Onboarding

#### Estrutura

- uma pergunta por tela;
- progresso dourado;
- salvamento por etapa;
- retomada após interrupção;
- tela final com recomendação explicada;
- CTA direto para a primeira oração.

#### Dados

- objetivo espiritual;
- momento atual;
- tempo disponível;
- período preferido;
- práticas de interesse;
- experiência de oração;
- preferência por leitura ou áudio.

#### Aceite

- respostas geram tags reais;
- recomendação usa tags, duração e histórico;
- usuário pode alterar a recomendação;
- o onboarding nunca precisa ser refeito por falha de rede.

### 6.7. Landing

#### Sequência

1. promessa emocional;
2. benefício concreto;
3. captura real da Home;
4. Caminhos;
5. Regra de Vida;
6. Biblioteca;
7. confiança editorial;
8. depoimentos reais;
9. FAQ;
10. CTA.

#### Visual

- hero preto;
- arco dourado;
- frase curta;
- tela real do produto;
- seções marfim alternadas com blocos escuros;
- fotografia e ilustração próprias.

#### Regra

Nenhum recurso pode ser anunciado como pronto antes de funcionar e estar disponível.

---

## 7. Modelo técnico desejado

### Fonte única

O modelo `prayer_tracks` deve se tornar a única fonte de:

- Caminho atual;
- dia atual;
- etapa atual;
- conclusão;
- histórico;
- progresso;
- recomendação;
- Dashboard.

O legado deve ser migrado de forma controlada:

1. adicionar campos e tabelas necessárias;
2. migrar dados;
3. trocar leituras;
4. validar;
5. bloquear novas escritas antigas;
6. remover o legado apenas depois da homologação.

### Alterações de domínio

#### Progresso de Caminho

Adicionar ou normalizar:

- `last_step_index`;
- `last_accessed_at`;
- `paused_at`;
- `resumed_at`;
- versão editorial iniciada;
- conclusão do Caminho;
- razão da recomendação.

#### Regra de Vida

Criar:

- `life_rules`;
- `life_rule_items`;
- horário;
- período do dia;
- recorrência;
- posição;
- status;
- duração estimada;
- conteúdo ou prática vinculada.

#### Favoritos

Criar um modelo genérico:

- `user_favorites`;
- `target_type`;
- `target_id`;
- índice único por usuário e alvo.

#### Progresso de conteúdo

Criar:

- `content_progress`;
- posição;
- duração consumida;
- último acesso;
- conclusão.

#### Governança editorial

Adicionar a Caminhos e conteúdos:

- autor;
- fonte;
- licença/direitos;
- revisor;
- data de revisão;
- estado editorial;
- versão;
- data de publicação;
- arquivamento.

#### Pagamentos

Formalizar uma máquina de estados para:

- trial;
- ativo;
- expirado;
- cancelado;
- reembolsado;
- chargeback;
- vencido;
- processamento pendente;
- falha reprocessável.

### APIs principais

- `GET /api/user/home`
- `GET /api/user/tracks/current`
- `POST /api/user/tracks/:id/start`
- `PATCH /api/user/tracks/current/progress`
- `POST /api/user/tracks/complete-day`
- `POST /api/user/tracks/current/pause`
- `POST /api/user/tracks/current/resume`
- `GET/POST/PATCH /api/user/life-rule`
- `GET/POST/DELETE /api/user/favorites`
- `GET/PATCH /api/user/content-progress`
- `GET /api/content/:id/access`

O endpoint antigo de mídia deve ser aposentado depois da migração.

---

## 8. Roadmap de implementação

As durações são faixas indicativas, não compromisso. Dependem de disponibilidade técnica, editorial, jurídica e das integrações externas.

### Etapa 0 — preparação

**Faixa:** 3–5 dias.

#### Entregas

- congelar o escopo da beta;
- criar ambiente de homologação isolado;
- configurar Git e CI inicial;
- documentar variáveis;
- converter P0/P1 em backlog rastreável;
- aprovar “Luz no Claustro”;
- iniciar os três Caminhos editoriais.

#### Aceite

- homologação não altera usuários ou cobranças reais;
- cada bloqueador possui teste de aceite;
- recursos fora do núcleo ficam explicitamente adiados.

### Etapa 1 — segurança e cobrança

**Faixa:** 1–2 sprints.

#### Entregas

- corrigir RLS e Storage Premium;
- remover leitura geral do bucket;
- unificar a autorização;
- aposentar o endpoint antigo de mídia;
- webhook transacional, ordenado e reprocessável;
- cancelamento Cakto antes da exclusão;
- rate limiting;
- CSP;
- logs estruturados sem conteúdo espiritual privado.

#### Aceite

- matriz anônimo/gratuito/trial/ativo/expirado/cancelado/reembolso/chargeback/admin passa;
- usuário sem direito não obtém conteúdo Premium;
- retry recupera evento falho;
- exclusão não deixa cobrança ativa.

### Etapa 2 — sistema visual base

**Faixa:** 1 sprint; pode iniciar em paralelo à Etapa 1.

#### Ordem no código

1. tokens em `apps/web/src/index.css`;
2. temas Claustro/Vigília;
3. tipografia e escala;
4. botões, campos, cards, badges e estados;
5. `AppShell`;
6. barra móvel;
7. sidebar;
8. documentação dos componentes.

#### Componentes

- `AppHeader`;
- `PrimaryNav`;
- `DailyPrayerCard`;
- `SevenDayProgress`;
- `PathCard`;
- `PrayerStep`;
- `PrayerControls`;
- `RecommendationReason`;
- `IntentionPicker`;
- `PaywallSheet`;
- `EmptyState`;
- `ErrorState`;
- `OfflineState`;
- `LockedState`;
- `CompletionState`.

#### Aceite

- tokens substituem cores diretas;
- claro e escuro possuem contraste AA;
- fonte não é escalada duas vezes;
- componentes funcionam de 320 px até desktop;
- motion reduzido é respeitado.

### Etapa 3 — núcleo de oração

**Faixa:** 2 sprints.

#### Entregas

- `prayer_tracks` como fonte única;
- etapa salva;
- pausa e retomada;
- seleção por tags, duração e histórico;
- conteúdo gratuito antes do paywall;
- escolher → iniciar → rezar → concluir → progredir → próximo Caminho;
- migração da página Progresso;
- `/api/user/home`;
- testes de interrupção e idempotência.

#### Aceite

- usuário completa dois Caminhos consecutivos;
- retoma após fechar e em outro aparelho;
- duplo clique não duplica conclusão;
- Home e player mostram o mesmo estado.

### Etapa 4 — administração e conteúdo

**Faixa:** 1–2 sprints; parte pode ocorrer em paralelo à Etapa 3.

#### Entregas

- corrigir token de upload;
- alinhar nomes de campos;
- corrigir publicação, arquivamento e restauração;
- tornar arquivo e registro consistentes;
- versionar dias publicados;
- incluir metadados editoriais;
- publicar três Caminhos revisados;
- retirar exemplos da apresentação pública.

#### Aceite

- editor cria e publica sem SQL;
- conteúdo em andamento não muda retroativamente;
- nada em rascunho é público;
- um Caminho é gratuito e pelo menos dois podem ser Premium.

### Etapa 5 — experiência funcional da beta

**Faixa:** 2 sprints.

#### Ordem das telas

1. Início;
2. Momento de oração;
3. Onboarding;
4. Caminhos e detalhe;
5. Regra de Vida;
6. Biblioteca;
7. Favoritos e Intenções;
8. Progresso;
9. Perfil e paywall;
10. Landing.

#### Aceite

- fluxo principal funciona em 320–430 px;
- teclado e leitor de tela funcionam;
- mudanças de etapa são anunciadas;
- texto possui três tamanhos;
- não há propaganda durante a oração;
- landing usa capturas reais.

### Etapa 6 — qualidade e operação

**Faixa:** 1 sprint.

#### Entregas

- lint corrigido;
- frontend incluído no typecheck;
- testes unitários;
- testes de integração;
- E2E;
- CI obrigatório;
- bundle dividido por rota;
- PWA, favicon, idioma e SEO corrigidos;
- monitoramento e alertas;
- backup/restauração;
- smoke test e rollback;
- revisão jurídica;
- suporte documentado.

#### Aceite

- nenhum P0 aberto;
- nenhum P1 no núcleo, privacidade ou cobrança;
- pipeline verde;
- alertas e rollback testados;
- promessas da landing correspondem ao app.

### Etapa 7 — beta fechada

**Faixa:** 2–4 semanas de uso real.

#### Público

30–50 convidados em aparelhos variados.

#### Métricas

- conclusão do onboarding;
- início do primeiro dia;
- conclusão dos sete dias;
- início do segundo Caminho;
- retomadas bem-sucedidas;
- erros de acesso;
- incidentes de assinatura;
- pedidos de suporte;
- abandono durante a oração;
- problemas de acessibilidade.

Não registrar conteúdo de intenções, notas ou orações pessoais em analytics.

#### Saída

- zero incidente crítico de cobrança ou vazamento;
- dois Caminhos comprovados por usuários reais;
- problemas possuem logs suficientes;
- conteúdo é compreendido sem orientação manual;
- nenhum P0 e nenhum P1 no núcleo.

---

## 9. Evolução depois da beta

### Onda 1 — profundidade pessoal

- Regra de Vida com modelos;
- lembretes;
- favoritos genéricos completos;
- notas privadas;
- recomendações explicadas;
- calendário de presença;
- marcos discretos.

### Onda 2 — Biblioteca e mídia

- áudio com posição sincronizada;
- vídeo e e-books;
- filtros completos;
- conteúdo relacionado;
- downloads selecionados;
- novenas;
- séries e coleções.

### Onda 3 — expansão editorial

- calendário litúrgico;
- liturgia diária;
- Bíblia;
- exames de consciência;
- coleções temáticas;
- compartilhamento seguro.

Bíblia e liturgia somente entram depois da definição de fonte, contrato, tradução e licença.

---

## 10. Itens que não devem competir com a beta

- comunidade;
- comentários;
- feed;
- ranking;
- gamificação;
- direção espiritual por IA;
- marketplace;
- transmissão de missas;
- grande catálogo de vídeo;
- offline completo;
- automação avançada de recomendação;
- Bíblia ou liturgia sem licença;
- cópia de recursos visuais do Capela.

---

## 11. Estimativa

Com uma pessoa full-stack, apoio de design e produção editorial em paralelo:

- **8–12 semanas** para abrir a beta fechada;
- **2–4 semanas** de validação com convidados;
- ondas posteriores liberadas conforme conteúdo e licenças.

Se uma única pessoa acumular código, design, conteúdo, jurídico e integrações, a duração aumenta. O caminho crítico não é apenas programação: Cakto/n8n, revisão jurídica e três Caminhos reais precisam começar desde a Etapa 0.

---

## 12. Como executar com o Codex

Cada etapa deve ser uma tarefa independente, com escopo pequeno e critérios verificáveis.

### Tarefa 1 — proteção Premium

> Audite e corrija somente as policies RLS e Storage que controlam conteúdos Premium. Crie uma migration reversível, testes para anônimo, gratuito, trial, ativo, expirado e admin, e não altere a interface.

### Tarefa 2 — assinatura

> Transforme o processamento de eventos de assinatura em uma máquina de estados transacional, idempotente, ordenada e reprocessável. Inclua testes para duplicidade, falha, reembolso, chargeback e evento fora de ordem.

### Tarefa 3 — sistema visual

> Implemente o sistema “Luz no Claustro” somente nos tokens e componentes base. Use obsidiana, marfim e dois dourados acessíveis. Preserve funcionalidades e valide contraste, 320 px e modo escuro.

### Tarefa 4 — jornada de Caminhos

> Torne `prayer_tracks` a fonte única do Dashboard, player e Progresso. Implemente salvar etapa, pausar, retomar, próximo Caminho, histórico e acesso gratuito. Valide dois Caminhos consecutivos.

### Tarefa 5 — telas principais

> Reestruture Início, Momento de oração, Caminhos e Onboarding com os componentes do sistema visual. Não implemente recursos ainda sem backend e não anuncie conteúdo demonstrativo.

### Tarefa 6 — porta da beta

> Implemente lint, typecheck completo, testes de RLS, integração e E2E, CI, PWA, observabilidade, smoke test e rollback. Gere um relatório de release com os critérios da beta.

---

## 13. Primeiro incremento recomendado

O trabalho deve começar em duas frentes paralelas:

### Frente técnica

1. ambiente de homologação;
2. migration corretiva de RLS/Storage;
3. matriz de acesso;
4. correção do webhook;
5. cancelamento seguro.

### Frente visual

1. tokens da nova paleta;
2. temas Claustro e Vigília;
3. botões, cards e campos;
4. novo `AppShell`;
5. protótipo funcional da nova Home;
6. protótipo funcional do novo player.

O primeiro marco visual deve mostrar **Início + Momento de oração** com dados reais. O primeiro marco técnico deve provar que conteúdo Premium e cobrança estão seguros. Juntos, eles formam a fundação correta para o restante do produto.

