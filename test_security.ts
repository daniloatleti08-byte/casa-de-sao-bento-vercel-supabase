/**
 * Atalho legado preservado sem mutações.
 *
 * A matriz automatizada de segurança roda em `npm test`. A validação contra
 * uma implantação usa `npm run smoke:api` e as contas isoladas descritas em
 * docs/OPERACAO-BETA.md.
 */
console.error(
  'Use `npm test` para contratos locais e `npm run smoke:api` para homologação.',
);
process.exitCode = 1;
