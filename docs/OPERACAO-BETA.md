# Operação da beta — Casa de São Bento

Este documento transforma os gates do plano **Luz no Claustro** em um procedimento
operacional. Ele não autoriza publicação em produção e não substitui a validação
jurídica, editorial ou comercial.

## 1. Ambientes

- **Local:** dados descartáveis e Supabase local.
- **Homologação:** projeto Supabase, Cakto/n8n e domínio exclusivos; nenhuma cobrança
  ou mensagem para usuários reais.
- **Produção:** só depois dos cinco gates registrados em
  `IMPLEMENTACAO-LUZ-NO-CLAUSTRO.md`.

Nunca reutilize `SUPABASE_SERVICE_ROLE_KEY`, segredos do n8n ou credenciais de
cancelamento entre homologação e produção.

## 2. Ordem de preparação

1. criar backup lógico e registrar o identificador do backup;
2. auditar assinaturas `active` sem `current_period_end` com dados do provedor;
3. aplicar migrations na ordem dos nomes, incluindo `100000`, `110000`,
   `120000`, `125000`, `130000` e `131000`;
4. executar a matriz RLS com usuários anônimo, gratuito, trial, ativo, expirado,
   cancelado, reembolsado, chargeback e admin;
5. configurar `CAKTO_CANCELLATION_URL` HTTPS e
   `CAKTO_CANCELLATION_SECRET`;
6. configurar `RATE_LIMIT_HASH_SECRET` com ao menos 32 caracteres;
7. configurar URLs e segredos do webhook somente no ambiente correspondente;
8. publicar conteúdo apenas depois de autoria, fonte, direitos e revisão preenchidos;
9. executar `npm run quality`;
10. executar `HOMOLOGATION_BASE_URL=https://... npm run smoke:api`;
11. executar a jornada manual em 320 px, 390 px, 430 px e desktop;
12. registrar o resultado em `docs/RELATORIO-RELEASE-BETA.md`.

Se uma migration com o mesmo timestamp já estiver registrada no remoto, não
edite o arquivo aplicado: crie uma migration corretiva posterior e registre a
razão no relatório.

## 3. Smoke test depois do deploy

- `/` abre a landing correta;
- `/entrar` permite autenticação de homologação;
- `/app` redireciona usuários não autenticados;
- `GET /api/user/home` responde apenas ao titular e usa calendário de São Paulo;
- onboarding salva e retoma cada etapa;
- um Caminho gratuito inicia, salva etapa, pausa, retoma e conclui;
- o segundo Caminho não repete o primeiro;
- conteúdo Premium nega acesso a gratuito/expirado;
- Caminho Premium nega salvar etapa e concluir dia depois que o direito expira;
- Biblioteca não expõe `storage_path`;
- Regra de Vida alterada aparece na Home;
- exportação devolve somente dados do usuário autenticado;
- exclusão é bloqueada quando o cancelamento externo não é confirmado;
- PWA, offline e 404 carregam os ativos da Casa de São Bento.

### Jornada de aceite autenticada

Use contas descartáveis e conteúdos aprovados apenas em homologação.

1. criar usuário gratuito e concluir o onboarding;
2. confirmar que a Home recomenda um Caminho gratuito;
3. iniciar, avançar uma etapa, fechar o navegador e retomar;
4. pausar, entrar em outro aparelho/navegador e retomar;
5. associar uma intenção ativa e concluir o dia;
6. repetir o clique de conclusão e confirmar que não há duplicação;
7. avançar datas somente por mecanismo controlado de homologação;
8. concluir os sete dias e iniciar um segundo Caminho diferente;
9. confirmar que Home, Hoje, Caminhos e Progresso exibem o mesmo estado;
10. expirar o direito Premium e confirmar bloqueio no catálogo, mídia, etapa,
    retomada e conclusão;
11. restaurar um direito válido e confirmar retomada sem perda de progresso;
12. exportar a conta e conferir que nenhum dado de outro usuário aparece.

## 4. Monitoramento mínimo

Criar alertas no provedor de hospedagem para:

- taxa de respostas 5xx;
- respostas 429 persistentemente acima do esperado;
- falhas da RPC `process_subscription_event`;
- eventos com `processed = false`;
- falhas de cancelamento/exclusão;
- erro na geração de URL assinada;
- falhas no health check administrativo;
- duração e erro do build/deploy.

O health check administrativo é `GET /api/admin/health` e exige token de
administrador. O smoke remoto aceita esse token temporário por
`HOMOLOGATION_ADMIN_TOKEN`; não grave o token em arquivo.

Logs não podem conter intenção, oração pessoal, texto de Regra de Vida, token,
telefone completo, payload integral de pagamento ou URL assinada.

## 5. Rollback

### Frontend e funções

1. interromper novos deploys;
2. promover o último deployment previamente validado na Vercel;
3. repetir o smoke test;
4. manter o deployment defeituoso preservado para diagnóstico;
5. registrar horário, versão, impacto e responsável.

### Banco

As migrations deste marco são aditivas. Não executar `DROP`, reset ou restauração
diretamente em produção como primeira resposta.

1. bloquear a funcionalidade afetada;
2. criar um novo backup antes de qualquer correção;
3. preferir uma migration corretiva aditiva;
4. restaurar backup somente em ambiente novo e após autorização do responsável
   pelos dados;
5. reconciliar eventos de assinatura recebidos durante o incidente.

### Cobrança

Nunca altere manualmente um estado terminal para ativo. Reprocesse o evento confiável
do provedor pela RPC idempotente e confirme que a assinatura externa corresponde ao
mesmo identificador.

## 6. Gate externo obrigatório

Antes da beta fechada ainda são necessárias evidências humanas ou externas:

- três Caminhos completos com revisão pastoral/editorial;
- direitos de textos, imagens, áudios e vídeos;
- Termos, Privacidade e Cancelamento revisados;
- teste real da Cakto/n8n em homologação;
- backup e restauração ensaiados;
- teste de teclado/leitor de tela;
- responsável e canal de suporte definidos.

Código verde é condição necessária, mas não substitui esses gates. Enquanto
qualquer item permanecer sem evidência, o estado correto é “candidato à
homologação”, não “produção pronta”.
