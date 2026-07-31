# Execução — Luz no Claustro

Plano aprovado: `docs/PLANO-IMPLEMENTACAO-LUZ-NO-CLAUSTRO.md`.

## Objetivo

Entregar a Casa de São Bento como uma aplicação web de oração segura, acessível e coerente, com Regra de Vida, Caminhos de sete dias, Biblioteca, progresso e assinatura, usando a identidade visual preto–marfim–dourado.

## Premissas de execução

- Preservar React, Vite, Supabase e funções Vercel.
- Manter o núcleo gratuito e usar Premium para profundidade.
- Não copiar código, textos, imagens, ícones ou composição do Capela.
- Aplicar migrations aditivas e evitar perda de dados.
- Não operar cobranças nem dados reais durante testes.
- Não publicar em produção antes dos gates de segurança e qualidade.
- Não inventar revisão jurídica, direitos editoriais ou credenciais externas.
- Implementar integrações externas por contratos testáveis e registrar o que ainda exigir configuração real.

## Frentes

### A. Segurança e cobrança

- [ ] Corrigir RLS de conteúdos e Storage Premium.
- [ ] Unificar a regra de autorização.
- [ ] Tornar eventos de assinatura reprocessáveis e ordenados.
- [ ] Preparar cancelamento externo antes da exclusão da conta.
- [ ] Adicionar headers e rate limiting aplicáveis.
- [ ] Criar matriz de testes de acesso e assinatura.

### B. Núcleo funcional

- [ ] Tornar `prayer_tracks` a fonte única.
- [ ] Implementar início, pausa, retomada e etapa atual.
- [ ] Corrigir recomendação por tags e histórico.
- [ ] Permitir Caminho gratuito antes do paywall.
- [ ] Migrar Progresso.
- [ ] Implementar Regra de Vida essencial.
- [ ] Implementar favoritos genéricos e progresso de conteúdo.

### C. Administração e conteúdo

- [ ] Corrigir upload e contratos do editor.
- [ ] Corrigir publicar, arquivar e restaurar.
- [ ] Versionar conteúdo em uso.
- [ ] Adicionar metadados editoriais.
- [ ] Preparar seeds versionados sem publicar exemplos como definitivos.

### D. Sistema visual

- [ ] Criar tokens Claustro/Vigília.
- [ ] Consolidar componentes base.
- [ ] Atualizar shell e navegação.
- [ ] Redesenhar Início e Momento de oração.
- [ ] Redesenhar Onboarding, Caminhos, Regra e Biblioteca.
- [ ] Atualizar landing somente com recursos reais.

### E. Qualidade e operação

- [ ] Corrigir lint.
- [ ] Incluir frontend no typecheck.
- [ ] Criar testes unitários, integração e E2E.
- [ ] Configurar CI.
- [ ] Corrigir PWA, SEO e 404.
- [ ] Adicionar observabilidade, smoke test e documentação de rollback.
- [ ] Executar auditoria final de segurança e acessibilidade.

## Gates

### Gate 1 — build local

- build, lint e typecheck passam;
- nenhuma credencial é exposta;
- migrations validam sintaticamente.

### Gate 2 — segurança

- usuário gratuito não acessa Premium;
- evento falho pode ser reprocessado;
- estados de assinatura não regridem;
- exclusão de conta não declara cancelamento sem confirmação externa.

### Gate 3 — jornada

- onboarding gera recomendação;
- usuário inicia, interrompe e retoma;
- conclui dois Caminhos consecutivos;
- Home, player e Progresso mostram o mesmo estado.

### Gate 4 — experiência

- fluxos principais funcionam entre 320 e 430 px;
- WCAG AA nos componentes e jornadas essenciais;
- modos Claustro e Vigília;
- nenhuma promessa pública excede o produto.

### Gate 5 — beta

- nenhum P0 aberto;
- testes automatizados passam;
- integrações externas validadas em homologação;
- conteúdo, jurídico e suporte aprovados pelos responsáveis.

## Registro de execução

Este arquivo será atualizado conforme cada frente for implementada e verificada.
