# Casa de São Bento — instruções para agentes

## Norte do produto

- Siga `docs/PLANO-IMPLEMENTACAO-LUZ-NO-CLAUSTRO.md`.
- Preserve a identidade autoral “Luz no Claustro”; não copie Capela nem outros
  produtos.
- O núcleo gratuito deve continuar utilizável. Premium amplia profundidade.
- Não invente revisão pastoral, jurídica, editorial, direitos ou conteúdo
  licenciado.

## Arquitetura

- Frontend: React/Vite em `apps/web`.
- API: funções Vercel em `api`.
- Domínio/serviços: `lib/server`.
- Banco/RLS/Storage: migrations aditivas em `supabase/migrations`.
- `prayer_tracks` é a fonte única do Caminho, dia, progresso e histórico.
- Toda autorização Premium usa a regra canônica de entitlement.

## Segurança

- Nunca registre intenções, orações pessoais, Regra de Vida, tokens, telefone
  completo, payload integral de cobrança ou URL assinada.
- Não exponha `SUPABASE_SERVICE_ROLE_KEY` nem segredos com prefixo `VITE_`.
- Não enfraqueça RLS para facilitar o frontend.
- Migrations já aplicadas não devem ser reescritas em produção; crie uma
  migration corretiva com novo timestamp.
- Testes mutáveis só podem usar homologação isolada e autorização explícita.

## Antes de entregar

Execute:

```sh
npm run quality
```

Quando houver ambiente isolado, siga também `docs/OPERACAO-BETA.md`. Não declare
produção pronta sem os gates externos de conteúdo, jurídico, Cakto/n8n,
backup/restauração e acessibilidade assistiva.
