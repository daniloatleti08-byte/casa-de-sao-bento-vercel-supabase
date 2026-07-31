/**
 * Atalho legado preservado sem criar ou excluir contas.
 *
 * O fluxo autenticado completo exige o projeto isolado de homologação,
 * Caminhos editorialmente aprovados e credenciais temporárias. Siga a seção
 * "Jornada de aceite" de docs/OPERACAO-BETA.md.
 */
console.error(
  'Fluxo mutável bloqueado fora da homologação. Consulte docs/OPERACAO-BETA.md.',
);
process.exitCode = 1;
