# Especificação de Produto — Casa de São Bento

**Versão:** 1.0  
**Data:** 30 de julho de 2026  
**Status:** proposta para validação  
**Referência analisada:** [Capela — Minha Biblioteca Católica](https://bibliotecacatolica.com.br/capela/)

---

## 1. Resumo executivo

A Casa de São Bento será um aplicativo católico de oração e formação espiritual para pessoas que desejam criar constância, recolhimento e ordem na vida de fé.

A experiência toma como referência a clareza, a leveza visual e a centralização de práticas espirituais encontradas no Capela. A identidade, a proposta e os fluxos da Casa de São Bento, porém, serão próprios: o produto será organizado em torno de uma **Regra de Vida pessoal** e de **Caminhos de 7 dias**, inspirados na espiritualidade beneditina.

O aplicativo deve fazer o usuário sentir que entrou em um espaço de silêncio e direção, não em uma rede social, loja de conteúdo ou sistema de produtividade.

### Proposta em uma frase

> Uma casa digital de oração que ajuda cada pessoa a construir sua Regra de Vida, um dia de cada vez.

### Promessa central

Em poucos minutos por dia, o usuário recebe um caminho de oração coerente com seu momento, acompanha sua constância e reúne em um só lugar orações, intenções, reflexões e conteúdos formativos.

### Modelo de negócio considerado nesta spec

- Cadastro gratuito.
- Teste Premium de 48 horas, sem cartão.
- Assinatura de R$ 29,90/mês após o teste.
- Conteúdos gratuitos suficientes para demonstrar valor antes da assinatura.
- Comunicação explícita do preço e do que acontece ao final do teste.

---

## 2. O que aproveitar da referência

A página e o produto Capela comunicam estes padrões de valor:

- oração diária como ação principal;
- conteúdo espiritual reunido em um único ambiente;
- plano pessoal para organizar práticas;
- navegação simples e visual sereno;
- orações, novenas, Bíblia, liturgia, favoritos e anotações;
- conteúdo apresentado com autoridade e fidelidade à tradição católica;
- personalização sem transformar a fé em “gamificação pesada”;
- depoimentos e demonstrações visuais do aplicativo na página pública;
- acesso rápido a tarefas recorrentes.

Esses padrões devem ser reinterpretados para a Casa de São Bento.

### O que não deve ser copiado

- nome, logotipo, textos, ilustrações ou identidade do Capela;
- paleta laranja e composição visual idêntica;
- mesmas nomenclaturas e mesma ordem de navegação;
- imagens de santos ou capturas de tela da referência;
- textos litúrgicos, traduções bíblicas ou orações sem confirmação de direitos de uso;
- estrutura de monetização da referência, pois o Capela se apresenta como gratuito e a Casa de São Bento tem assinatura.

---

## 3. Posicionamento próprio

### Território da marca

**Silêncio, ordem, perseverança, acolhimento e tradição.**

### Ideia central

São Bento não aparece apenas como tema decorativo. A espiritualidade beneditina orienta o funcionamento do produto:

- regularidade em vez de intensidade ocasional;
- oração adaptada à vida real;
- pequenos compromissos sustentáveis;
- equilíbrio entre oração, leitura, reflexão e ação;
- progresso sem culpa;
- recolhimento sem isolamento.

### Diferencial competitivo

Enquanto uma biblioteca espiritual responde “o que posso rezar?”, a Casa de São Bento responde:

> “Como posso construir uma vida de oração possível e constante no momento em que estou vivendo?”

### Vocabulário próprio recomendado

| Conceito genérico | Nome na Casa de São Bento |
|---|---|
| Plano de vida | Regra de Vida |
| Trilhas | Caminhos |
| Rotina diária | Oração de hoje |
| Streak | Constância |
| Biblioteca | Biblioteca da Casa |
| Player de oração | Momento de oração |
| Conteúdo recomendado | Para o seu momento |
| Concluir tarefa | Encerrar oração |

“Constância” deve substituir linguagem competitiva como “sequência”, “recorde” ou “meta batida” sempre que possível.

---

## 4. Público principal

### Persona primária

Católico adulto, com rotina corrida, que deseja rezar com mais constância, mas:

- não sabe por onde começar;
- alterna entre muitos aplicativos, mensagens e arquivos;
- abandona práticas longas;
- procura direção sem linguagem excessivamente técnica;
- usa principalmente o celular;
- valoriza tradição, acolhimento e privacidade.

### Necessidades principais

1. Começar a rezar em menos de 30 segundos.
2. Saber o que fazer hoje sem pesquisar muito.
3. Adaptar a prática ao tempo disponível.
4. Guardar intenções e reflexões com privacidade.
5. Retomar depois de uma pausa sem culpa.
6. Encontrar conteúdo católico confiável.

### Jobs to be done

- “Quando eu abrir o app, quero saber qual é o próximo pequeno passo para rezar.”
- “Quando eu estiver ansioso ou desanimado, quero encontrar um caminho apropriado sem me perder em centenas de opções.”
- “Quando eu assumir uma prática, quero acompanhar minha continuidade sem me sentir punido por falhar.”
- “Quando eu fizer uma reflexão pessoal, quero ter certeza de que ela é privada.”

---

## 5. Princípios de experiência

### 5.1. Oração antes de exploração

A primeira tela deve priorizar a oração de hoje. Catálogos, destaques comerciais e estatísticas são secundários.

### 5.2. Um próximo passo claro

Cada tela deve ter uma ação principal evidente. Evitar vários botões com o mesmo peso visual.

### 5.3. Profundidade progressiva

O usuário pode começar em 3 minutos e aprofundar a experiência quando desejar.

### 5.4. Continuidade sem culpa

Se o usuário ficar alguns dias sem entrar, a comunicação deve convidar à retomada:

> “A Casa continua aberta. Vamos recomeçar com calma?”

Não usar mensagens de perda, fracasso ou punição.

### 5.5. Personalização transparente

Explicar por que um caminho foi recomendado:

> “Sugerido porque você escolheu paz interior e 5 minutos por dia.”

### 5.6. Comercialização discreta e honesta

O paywall deve explicar valor, preço, período e cancelamento. Nunca interromper uma oração já iniciada para vender.

### 5.7. Conteúdo com procedência

Toda oração, texto bíblico, reflexão ou ensinamento deve exibir fonte, autoria, revisão e situação de direitos.

---

## 6. Arquitetura de informação

### Navegação principal mobile

| Aba | Objetivo | Conteúdo |
|---|---|---|
| Início | mostrar o próximo passo | saudação, oração de hoje, caminho ativo, atalhos e retomadas |
| Hoje | executar a prática diária | etapas da oração, áudio opcional, intenção, reflexão e conclusão |
| Caminhos | escolher uma jornada | caminhos de 7 dias, Regra de Vida e recomendações |
| Biblioteca | explorar e salvar | orações, novenas, áudios, vídeos, e-books e favoritos |
| Perfil | controlar a experiência | progresso, intenções, notas, assinatura, acessibilidade e conta |

### Navegação desktop

Usar barra lateral com os mesmos cinco destinos. Itens secundários podem aparecer abaixo de “Perfil”:

- Minhas intenções;
- Favoritos;
- Meu progresso;
- Configurações;
- Ajuda;
- Sair.

### Mapa de rotas recomendado

```text
/
├── entrar
├── cadastro
├── recuperar
├── termos
├── privacidade
├── cancelamento
└── app
    ├── hoje
    ├── caminhos
    │   ├── regra-de-vida
    │   └── :slug
    ├── biblioteca
    │   ├── oracoes
    │   ├── novenas
    │   ├── audios
    │   ├── videos
    │   └── :tipo/:slug
    ├── intencoes
    ├── notas
    ├── favoritos
    ├── progresso
    └── perfil
        ├── assinatura
        ├── notificacoes
        ├── acessibilidade
        └── conta
```

---

## 7. Fluxos principais

### 7.1. Cadastro e primeira oração

1. Usuário toca em “Começar gratuitamente”.
2. Cria conta com e-mail e senha.
3. Recebe explicação curta sobre a personalização.
4. Informa nome, objetivo espiritual, estado atual, tempo disponível, momento do dia e práticas de interesse.
5. O sistema apresenta uma recomendação com justificativa.
6. Usuário confirma sua primeira Regra de Vida.
7. Entra diretamente no primeiro Momento de oração.
8. Ao concluir, vê uma mensagem serena e a próxima data sugerida.

**Meta:** concluir cadastro e iniciar a primeira oração em até 4 minutos.

### 7.2. Uso diário

1. Usuário abre o aplicativo.
2. Vê “Oração de hoje” acima da dobra.
3. Toca em “Começar”.
4. Passa por etapas curtas.
5. Pode aumentar a fonte, ativar modo noturno ou ouvir áudio.
6. Registra uma intenção ou nota, se desejar.
7. Encerra a oração.
8. Vê progresso do caminho e uma única sugestão de continuidade.

### 7.3. Retomada

1. Sistema detecta ausência de dois ou mais dias.
2. A tela inicial apresenta convite de retorno sem zerar ou dramatizar o progresso.
3. Usuário escolhe:
   - continuar de onde parou;
   - fazer uma oração breve de recomeço;
   - ajustar sua Regra de Vida.

### 7.4. Descoberta de conteúdo

1. Usuário abre a Biblioteca.
2. Pesquisa por título, santo, intenção, duração ou tipo.
3. Abre a página de detalhe.
4. Pode rezar agora, favoritar ou adicionar à Regra de Vida.
5. O sistema preserva a posição em áudio, vídeo e leitura.

### 7.5. Conversão Premium

1. Usuário encontra um item Premium antes de iniciá-lo.
2. Paywall mostra benefícios diretamente relacionados à ação.
3. Exibe preço, periodicidade, renovação e canal de cancelamento.
4. Checkout recebe o identificador da conta.
5. Ao retornar, o acesso é atualizado sem novo login.

---

## 8. Especificação das telas

## 8.1. Página pública

### Objetivo

Explicar o produto, demonstrar a experiência e converter visitantes em testes gratuitos.

### Estrutura

1. **Cabeçalho**
   - marca;
   - “Como funciona”;
   - “O que você encontra”;
   - “Assinatura”;
   - “Entrar”;
   - CTA “Começar grátis”.

2. **Hero**
   - selo: “Sua Regra de Vida, todos os dias”;
   - título: “Uma casa de oração para levar com você”;
   - subtítulo orientado à constância;
   - CTA primário: “Começar teste gratuito”;
   - CTA secundário: “Conhecer a experiência”;
   - mockup real do aplicativo;
   - texto próximo ao CTA: “48 horas grátis. Sem cartão. Depois, R$ 29,90/mês.”

3. **Problema**
   - “Para que a oração não fique sempre para depois”;
   - três situações reais: falta de direção, falta de tempo e conteúdos dispersos.

4. **Benefício central**
   - Regra de Vida personalizada;
   - Caminhos de 7 dias;
   - momentos de 3 a 20 minutos.

5. **Recursos**
   - oração diária orientada;
   - biblioteca de orações;
   - intenções e notas;
   - áudios, vídeos e e-books;
   - favoritos;
   - constância e histórico.

6. **Demonstração**
   - carrossel com telas reais;
   - cada slide explica uma tarefa, não apenas um recurso.

7. **Autoridade e curadoria**
   - método de revisão;
   - fontes;
   - responsável editorial;
   - aviso de que o app não substitui sacerdote, direção espiritual ou cuidados de saúde.

8. **Depoimentos**
   - somente depoimentos reais e autorizados;
   - evitar relatos que prometam cura, milagre ou resultado garantido.

9. **Preço**
   - um plano simples;
   - benefícios;
   - preço;
   - teste;
   - renovação;
   - cancelamento.

10. **FAQ**
    - teste gratuito;
    - cobrança;
    - cancelamento;
    - conteúdo católico;
    - privacidade;
    - dispositivos compatíveis;
    - acesso offline.

11. **CTA final e rodapé**
    - repetir proposta;
    - links jurídicos;
    - suporte;
    - direitos autorais e créditos.

### Critérios de aceite

- CTA e preço visíveis sem rolagem em celular.
- Nenhum recurso demonstrado que ainda não exista deve ser apresentado como disponível.
- Imagens otimizadas em WebP/AVIF, com dimensões reservadas.
- LCP abaixo de 2,5 s em conexão móvel mediana.
- Links de termos, privacidade, cancelamento e suporte funcionais.

---

## 8.2. Onboarding

### Etapas

1. Nome.
2. O que deseja fortalecer.
3. Como tem se sentido.
4. Tempo diário disponível.
5. Melhor momento para rezar.
6. Práticas preferidas.
7. Lembrete opcional.
8. Regra de Vida recomendada.

### Mudanças sobre a implementação atual

- Manter as perguntas existentes.
- Trocar a tela final genérica por uma recomendação explicável.
- Separar consentimento para aviso de fim do teste do consentimento para lembretes de oração.
- Não tornar WhatsApp obrigatório.
- Permitir “Pular por agora” em perguntas sensíveis.
- Mostrar o tempo restante, não apenas a barra de progresso.

### Critérios de aceite

- Respostas são salvas a cada etapa.
- Usuário pode voltar sem perder dados.
- Recarregar a página retoma o onboarding.
- A recomendação final registra as tags usadas.
- Campos de sentimento não são apresentados como diagnóstico.

---

## 8.3. Início

### Hierarquia

1. Saudação e data litúrgica, quando disponível.
2. Card principal “Oração de hoje”.
3. Progresso do Caminho atual.
4. Ação “Continuar de onde parei”, quando aplicável.
5. Atalhos:
   - oração breve;
   - intenções;
   - favoritos;
   - Biblioteca.
6. “Para o seu momento”, com até três recomendações.
7. Estado da assinatura de forma discreta.

### Card principal

Deve conter:

- nome do Caminho;
- dia atual;
- título do dia;
- duração estimada;
- número de etapas;
- ação “Começar” ou “Continuar”;
- progresso visual de 7 dias.

### Critérios de aceite

- A ação diária aparece antes de estatísticas e ofertas.
- A tela usa o mesmo registro de trilha ativa que o player.
- Nunca existem duas trilhas ativas.
- Conclusão já registrada não pode ser duplicada.
- Conteúdo recomendado traz motivo da recomendação.

---

## 8.4. Momento de oração

### Estrutura

- cabeçalho reduzido;
- saída segura;
- nome do Caminho e dia;
- progresso entre etapas;
- conteúdo central;
- controles de fonte, modo noturno e áudio;
- voltar e continuar;
- “Encerrar oração” na última etapa.

### Tipos de etapa

- preparação;
- leitura;
- reflexão;
- oração principal;
- intenção;
- silêncio com temporizador opcional;
- prática espiritual;
- nota pessoal;
- encerramento.

### Comportamento

- salvar etapa atual automaticamente;
- tela sempre ativa durante a oração, se autorizado;
- áudio continua entre bloqueios de tela quando tecnicamente possível;
- saída pede confirmação somente se houver progresso não salvo;
- não mostrar paywall, banner promocional ou recomendação comercial durante a oração.

### Conclusão

Exibir:

- mensagem breve;
- “Dia X de 7 concluído”;
- próxima prática;
- opção de escrever uma nota;
- botão “Voltar ao início”.

### Critérios de aceite

- Fonte pode ser ampliada em pelo menos três níveis.
- Conteúdo funciona em 320 px de largura.
- Progresso é retomado após fechar o navegador.
- Conclusão é idempotente.
- Leitor de tela anuncia mudança de etapa.
- Animações respeitam `prefers-reduced-motion`.

---

## 8.5. Regra de Vida

### Objetivo

Permitir que o usuário organize práticas recorrentes sem precisar montar tudo do zero.

### Elementos

- momento preferido;
- duração;
- dias da semana;
- Caminho ativo;
- práticas fixas;
- lembretes;
- intenção principal;
- modo de retomada.

### Modelos iniciais

- Regra de Vida Essencial — 5 minutos;
- Manhã com São Bento — 10 minutos;
- Noite de recolhimento — 7 minutos;
- Recomeço em tempos difíceis — 5 minutos;
- Perseverança e paz — 10 minutos.

### Critérios de aceite

- Usuário pode começar por um modelo ou personalizar.
- Alterações futuras não reescrevem dias já concluídos.
- O resumo mostra duração total estimada.
- Lembretes têm consentimento próprio e podem ser desativados.

---

## 8.6. Caminhos

### Estrutura da listagem

- Caminho atual;
- recomendados;
- todos os Caminhos;
- concluídos.

### Card

- capa;
- título;
- tema;
- duração: 7 dias;
- média de minutos/dia;
- nível: essencial, aprofundamento ou contemplativo;
- selo gratuito/Premium;
- progresso, quando iniciado.

### Página de detalhe

- apresentação;
- para quem é;
- o que será praticado;
- programação dos sete dias;
- fontes e revisão;
- mídia incluída;
- CTA “Iniciar Caminho”.

### Regra

Não permitir iniciar um segundo Caminho antes de pausar ou concluir o atual.

---

## 8.7. Biblioteca da Casa

### Categorias

- Orações;
- Novenas;
- Áudios;
- Vídeos;
- E-books;
- São Bento;
- Salmos;
- Família;
- Proteção;
- Paz e ansiedade;
- Manhã e noite.

### Filtros

- tipo;
- duração;
- tema;
- santo/devoção;
- gratuito/Premium;
- baixado;
- não iniciado/em andamento/concluído.

### Detalhe do conteúdo

- título;
- descrição;
- capa;
- duração ou páginas;
- fonte e revisão;
- ação principal;
- favoritar;
- adicionar à Regra de Vida;
- progresso;
- conteúdos relacionados.

### Busca

Pesquisar por título, tema, santo e palavras-chave. Aceitar variações sem acento.

### Critérios de aceite

- Estado vazio orienta a próxima ação.
- URL assinada só é solicitada quando o usuário inicia conteúdo protegido.
- Conteúdo Premium não vaza por URL pública.
- Áudio e vídeo retomam da última posição.
- Favoritos são sincronizados por conta.

---

## 8.8. Intenções e notas

### Intenções

- criar;
- marcar como ativa, atendida ou arquivada;
- incluir opcionalmente na oração de hoje;
- manter privada por padrão.

### Notas

- associar a uma data, Caminho, oração ou trecho;
- editar e excluir;
- busca;
- bloqueio adicional opcional por PIN.

### Privacidade

As notas e os exames pessoais não devem aparecer em telemetria, logs de erro, dashboards administrativos ou notificações.

---

## 8.9. Progresso

### Mostrar

- dias de oração no período;
- Caminhos concluídos;
- minutos estimados;
- práticas mais frequentes;
- calendário de presença;
- marcos discretos.

### Não mostrar

- ranking;
- comparação com outros usuários;
- punição visual por dias perdidos;
- mensagens de culpa;
- promessas de resultado espiritual.

### Tom

> “Você reservou 6 momentos de oração neste mês.”

Evitar:

> “Você falhou por 4 dias.”

---

## 8.10. Paywall e assinatura

### Conteúdo obrigatório

- benefício contextual;
- lista resumida do Premium;
- R$ 29,90 por mês;
- renovação recorrente;
- situação do teste;
- canal de cancelamento;
- restaurar acesso;
- termos e privacidade.

### Critérios de aceite

- Nunca alegar que o cancelamento ocorre no app até essa integração existir.
- Compra aprovada atualiza o acesso de forma idempotente.
- Reembolso, chargeback, inadimplência e cancelamento têm estados próprios.
- Usuário mantém acesso aos próprios dados, notas e configurações após expiração.
- Exclusão de conta continua disponível sem assinatura.

---

## 9. Direção visual

### Sensação desejada

- silenciosa;
- acolhedora;
- nobre sem luxo excessivo;
- tradicional sem parecer antiga;
- leve, com bastante espaço;
- centrada no texto.

### Paleta

Manter a base que já existe no produto:

| Papel | Direção |
|---|---|
| Fundo | marfim quente |
| Texto e ação principal | azul profundo |
| Destaque | dourado envelhecido |
| Superfície | branco levemente aquecido |
| Sucesso | verde sóbrio |
| Erro | vermelho reservado |
| Modo noturno | azul quase preto, sem preto absoluto |

O dourado é destaque, não cor de grandes áreas nem de textos longos.

### Tipografia

- **Cormorant Garamond:** títulos, citações e momentos contemplativos.
- **DM Sans:** navegação, controles, textos auxiliares e leitura funcional.

Para textos longos de oração, validar legibilidade. Se necessário, usar uma serifada de leitura com altura-x maior do que a Cormorant.

### Escala

- título de página: 30–36 px;
- título de card: 20–24 px;
- texto de oração: 18 px padrão, ampliável para 22 e 26 px;
- texto funcional: 14–16 px;
- legenda: mínimo 12 px.

### Formas

- cantos de 16 a 24 px;
- botões principais em formato cápsula;
- bordas discretas;
- sombras curtas e suaves;
- uma superfície dominante por seção.

### Iconografia

- traço fino e consistente;
- cruz, livro, vela, sino, coração, caminho e mãos em oração;
- ícones não substituem rótulos na navegação principal;
- não usar medalhas ou símbolos sacros como decoração repetitiva.

### Imagens

- fotografia com luz natural e composição silenciosa;
- ilustrações sacras com licença documentada;
- evitar bancos de imagem com encenação artificial;
- evitar excesso de dourado, partículas, brilho ou estética “mística” genérica.

### Movimento

- transições de 200 a 350 ms;
- deslocamentos pequenos;
- sem confete;
- sem contadores agressivos;
- respeitar redução de movimento do sistema.

---

## 10. Componentes principais

1. `DailyPrayerCard`
2. `SevenDayProgress`
3. `PathCard`
4. `ContentCard`
5. `ContinueCard`
6. `RecommendationReason`
7. `PrayerStep`
8. `PrayerControls`
9. `IntentionPicker`
10. `PrivateNoteEditor`
11. `AudioPlayer`
12. `PaywallSheet`
13. `TrialStatus`
14. `SourceAndReview`
15. `EmptyState`
16. `OfflineState`
17. `ResumePrompt`

Todos devem prever estados de carregamento, vazio, erro, bloqueado, offline e concluído.

---

## 11. Conteúdo e governança editorial

### Metadados obrigatórios

Cada item deve armazenar:

- título;
- tipo;
- descrição;
- texto ou mídia;
- categoria;
- tags;
- autor;
- fonte;
- responsável pela revisão;
- data da revisão;
- situação de direitos;
- versão;
- status editorial;
- gratuito/Premium;
- data de publicação;
- data de arquivamento.

### Fluxo editorial

```text
Rascunho → Revisão doutrinal → Revisão textual → Direitos confirmados
→ Agendado → Publicado → Arquivado
```

### Regras

- Não publicar tradução bíblica sem licença ou confirmação de domínio público.
- Não atribuir frases a santos sem fonte verificável.
- Diferenciar oração tradicional, texto autoral, adaptação e paráfrase.
- Não apresentar conselho médico, financeiro ou psicológico como orientação espiritual.
- Toda promessa de proteção deve ser tratada em sentido devocional, sem garantia de resultado.

---

## 12. Requisitos funcionais

### Conta

- cadastro, login, recuperação e redefinição de senha;
- confirmação de e-mail configurável;
- atualização e exclusão de conta;
- exportação de dados;
- sessão persistente e segura.

### Personalização

- perfil espiritual;
- recomendação por tags;
- duração;
- momento;
- práticas;
- ajuste posterior;
- explicação da recomendação.

### Caminhos

- uma trilha ativa por usuário;
- sete dias;
- progresso manual;
- retomada;
- histórico;
- atribuição sem repetição;
- conteúdo versionado.

### Biblioteca

- busca e filtros;
- favoritos;
- progresso de mídia;
- conteúdo gratuito e Premium;
- URLs assinadas;
- publicação e arquivamento.

### Privacidade

- RLS;
- dados do usuário isolados;
- notas privadas;
- consentimentos separados;
- exclusão;
- auditoria administrativa sem acesso ao texto privado.

### Administração

- CRUD de conteúdo;
- CRUD de Caminhos e dias;
- pré-visualização;
- fluxo editorial;
- agendamento;
- upload;
- validação de mídia;
- proteção contra alteração destrutiva de conteúdo já iniciado.

---

## 13. Modelo técnico e ajuste necessário no projeto atual

O projeto já possui boa parte da base:

- React + Vite;
- Supabase Auth, PostgreSQL, RLS e Storage;
- Vercel;
- Cakto;
- n8n e Evolution API;
- painel administrativo;
- `prayer_tracks`;
- `prayer_track_days`;
- `user_track_progress`;
- `user_track_day_completions`;
- `user_track_history`;
- `content_items`;
- intenções, favoritos e progresso de conteúdo.

### Prioridade zero: fonte única da rotina

Hoje há dois conceitos ativos:

1. o painel usa `generateRoutine(profile)`, baseado nos modelos locais antigos;
2. o Momento de oração usa `/api/user/tracks/current` e o novo sistema de Caminhos.

Isso pode fazer o painel mostrar uma rotina diferente daquela aberta pelo usuário.

**Decisão proposta:** o sistema `prayer_tracks` passa a ser a fonte única de verdade. O painel deve consumir o mesmo endpoint da tela de oração.

### Ajustes de dados recomendados

#### Em `prayer_tracks`

- `slug`;
- `short_description`;
- `level`;
- `average_minutes`;
- `editorial_status`;
- `author`;
- `source_notes`;
- `reviewed_by`;
- `reviewed_at`.

#### Em `user_track_progress`

- `last_step_id`;
- `last_accessed_at`;
- `paused_at`;
- estado `paused`.

#### Nova tabela `life_rules`

- `user_id`;
- `title`;
- `preferred_time`;
- `duration_minutes`;
- `weekdays`;
- `reminders_enabled`;
- `active_track_id`;
- `created_at`;
- `updated_at`.

#### Nova tabela `private_notes`

- `user_id`;
- `context_type`;
- `context_id`;
- `body`;
- `locked`;
- `created_at`;
- `updated_at`.

#### Favoritos

Generalizar o modelo atual, hoje centrado em orações, para:

- `content_type`;
- `content_id`;
- `created_at`.

### APIs recomendadas

```text
GET    /api/user/home
GET    /api/user/tracks/current
POST   /api/user/tracks/start
POST   /api/user/tracks/pause
POST   /api/user/tracks/complete-day
PATCH  /api/user/tracks/progress
GET    /api/content
GET    /api/content/:id
POST   /api/content/:id/signed-url
GET    /api/user/life-rule
PUT    /api/user/life-rule
GET    /api/user/notes
POST   /api/user/notes
PATCH  /api/user/notes/:id
DELETE /api/user/notes/:id
```

`GET /api/user/home` deve agregar o necessário para a tela inicial em uma única resposta.

---

## 14. Requisitos não funcionais

### Performance

- LCP abaixo de 2,5 s;
- INP abaixo de 200 ms;
- CLS abaixo de 0,1;
- divisão de bundle por rota;
- imagens responsivas;
- cache de conteúdo público;
- skeletons sem deslocamento de layout.

### Acessibilidade

- WCAG 2.2 AA;
- contraste mínimo 4,5:1 para texto normal;
- foco visível;
- navegação por teclado;
- alvos de toque de pelo menos 44 × 44 px;
- rótulos acessíveis;
- tamanho de fonte configurável;
- modo noturno;
- redução de movimento;
- textos não dependem apenas de cor.

### Segurança

- service role apenas no servidor;
- RLS em toda tabela privada;
- URLs de mídia curtas e assinadas;
- validação de payload;
- limitação de requisições em autenticação e downloads;
- CSP;
- logs sem conteúdo de notas e intenções;
- webhooks idempotentes;
- segredo do n8n rotacionável.

### Resiliência

- estados offline claros;
- retry seguro;
- conclusão idempotente;
- não perder texto digitado;
- monitoramento de falhas de mídia;
- backup e restauração testados.

### PWA

- instalação no celular;
- shell básico offline;
- último conteúdo de texto previamente aberto disponível offline em fase posterior;
- nenhum dado privado em cache compartilhado.

---

## 15. Métricas de produto

### Ativação

- percentual que conclui o onboarding;
- percentual que inicia a primeira oração;
- percentual que conclui o primeiro dia;
- tempo até a primeira oração.

### Engajamento

- usuários que rezam em 3 ou mais dias por semana;
- taxa de conclusão de cada etapa;
- Caminhos iniciados e concluídos;
- retomadas após ausência;
- itens favoritados;
- consumo de áudio, vídeo e e-book.

### Retenção

- D1, D7 e D30;
- retorno após fim de Caminho;
- criação ou ajuste da Regra de Vida.

### Receita

- teste para assinatura;
- cancelamento;
- inadimplência;
- reembolso;
- receita recorrente;
- conversão por ponto de entrada do paywall.

### Guardrails

- abandono durante oração;
- erros de conclusão;
- chamados sobre cobrança;
- exclusões de conta;
- opt-out de notificações;
- tempo de resposta do suporte.

Não registrar o texto de orações pessoais, intenções ou notas como eventos analíticos.

---

## 16. Fases de entrega

### Fase 0 — Coerência técnica

- unificar painel e player em `prayer_tracks`;
- corrigir rotas para que toda tela protegida use o mesmo shell;
- estabilizar conclusão idempotente;
- validar trial, assinatura e webhooks;
- revisar textos com problemas de codificação;
- cadastrar conteúdo real e fontes.

### Fase 1 — Núcleo inspirado na referência

- nova navegação;
- nova tela Início;
- Momento de oração aprimorado;
- Caminhos e detalhe;
- Regra de Vida essencial;
- Biblioteca com busca e filtros;
- favoritos genéricos;
- intenções;
- progresso sereno;
- paywall contextual;
- página pública com capturas reais.

### Fase 2 — Profundidade

- notas privadas;
- áudio no player;
- lembretes;
- modelos avançados da Regra de Vida;
- retomada inteligente;
- downloads selecionados;
- calendário litúrgico.

### Fase 3 — Expansão editorial

- liturgia diária completa, após definir fonte e licença;
- Bíblia, após definir tradução e licença;
- exames de consciência revisados;
- novenas completas;
- coleções temáticas;
- compartilhamento de trechos sem expor dados privados.

---

## 17. Critérios de lançamento do MVP

O MVP pode ser lançado quando:

- cadastro, login e recuperação funcionarem;
- onboarding gerar uma recomendação real;
- painel e player exibirem o mesmo Caminho;
- houver pelo menos três Caminhos completos e revisados;
- houver conteúdo gratuito antes do paywall;
- progresso de sete dias for persistido corretamente;
- assinatura e estados de pagamento forem testados;
- arquivos Premium não puderem ser acessados publicamente;
- termos, privacidade, cancelamento e suporte estiverem publicados;
- usuário puder excluir a conta;
- não houver conteúdo demonstrativo apresentado como definitivo;
- experiência mobile passar por teste de 320 px a 430 px;
- acessibilidade básica e navegação por teclado forem verificadas;
- métricas não capturarem conteúdo espiritual privado.

---

## 18. Fora do escopo inicial

- comunidade, comentários e chat público;
- direção espiritual automatizada;
- diagnóstico emocional;
- aconselhamento médico, jurídico ou financeiro;
- ranking de usuários;
- moeda virtual;
- feed social;
- marketplace;
- transmissão de missas;
- promessas de cura, proteção física ou resultado espiritual;
- Bíblia e liturgia sem fonte e licença previamente definidas.

---

## 19. Resumo das decisões

1. A Casa de São Bento será inspirada na serenidade e organização do Capela, sem copiar sua identidade.
2. O centro da experiência será a **Regra de Vida**.
3. O principal formato editorial será o **Caminho de 7 dias**.
4. A tela inicial priorizará a oração de hoje.
5. A navegação mobile terá cinco destinos.
6. A progressão será acolhedora, sem culpa e sem competição.
7. O azul profundo, marfim e dourado existentes serão mantidos.
8. O sistema `prayer_tracks` será a fonte única de verdade.
9. Conteúdo terá procedência, revisão e situação de direitos.
10. Bíblia, liturgia e exames de consciência só entram após definição editorial e jurídica.
11. O paywall será contextual, discreto e transparente.
12. Intenções e notas serão privadas por padrão.

---

## 20. Próximo passo recomendado

Transformar esta spec em três artefatos de implementação:

1. wireframes mobile das cinco telas principais;
2. backlog técnico priorizado por sprint;
3. mapa de migração do painel atual para a nova arquitetura de navegação e dados.

