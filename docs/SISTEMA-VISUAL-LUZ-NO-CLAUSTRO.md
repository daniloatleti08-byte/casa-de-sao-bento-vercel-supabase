# Sistema visual — Luz no Claustro

## Intenção

“Luz no Claustro” traduz recolhimento, silêncio e constância sem reproduzir a
composição visual de outro aplicativo. A interface usa grandes áreas de respiro,
superfícies marfim, vigília em obsidiana e dourado como sinal de direção — nunca
como texto decorativo de baixo contraste.

## Temas

### Claustro

- fundo marfim `#F7F2E7`;
- superfícies pergaminho/branco;
- texto principal tinta `#1C1A16`;
- dourado legível `#765B20`;
- sombras suaves e bordas de pedra clara.

### Vigília

- fundo obsidiana `#0A0A08`;
- superfícies `#161512` e `#22201B`;
- texto marfim;
- dourado claro `#D5B46B`;
- bordas discretas, sem brilho excessivo.

### Sistema

O modo `system` acompanha `prefers-color-scheme`. A preferência fica no perfil,
e o `AuthContext` aplica uma única escala de fonte e um único tema por vez.

Os tokens canônicos estão em `apps/web/src/index.css`. Componentes não devem
repetir valores hexadecimais quando já existir um token semântico.

## Tipografia

- interface: **DM Sans**;
- títulos: **Cormorant Garamond**;
- oração/leitura longa: **Literata**.

As três opções de leitura aplicam escala global controlada (`0.9`, `1`, `1.15`).
Evite aumentar novamente o mesmo texto dentro de componentes.

## Primitivas

Exportadas por `apps/web/src/components/design-system/index.js`:

| Componente | Uso |
|---|---|
| `BrandMark` | assinatura visual da Casa |
| `ProfileAvatar` | acesso contextual ao perfil |
| `AppNavLink` | navegação desktop e móvel |
| `SanctuaryCard` | superfície Claustro ou Vigília |
| `GoldenKicker` | rótulo curto de seção |
| `SacredButton` | ações primária, dourada e contornada |

Classes semânticas disponíveis:

- `.app-shell-canvas`;
- `.claustro-sidebar`;
- `.mobile-sanctuary-bar`;
- `.sanctuary-surface`;
- `.vigilia-surface`;
- `.sacred-arch`;
- `.golden-kicker`;
- `.sacred-button`;
- `.sacred-field`;
- `.prayer-copy`.

Componentes específicos da jornada, como `DailyPrayerCard`,
`SevenDayProgress`, controles do Momento de oração, estados vazios, bloqueados e
de conclusão, ficam próximos da página que possui seu estado. Extraia para o
design system somente quando houver um segundo consumidor real.

## Navegação

No celular, a barra inferior contém exatamente:

1. Início;
2. Caminhos;
3. Hoje;
4. Regra;
5. Biblioteca.

Itens secundários permanecem na navegação de perfil/desktop. A área central de
oração pode usar layout imersivo sem propaganda.

## Movimento

- transições rápidas: `--motion-fast`;
- troca de etapa: `--motion-step`;
- easing: `--ease-contemplative`;
- `prefers-reduced-motion: reduce` desativa deslocamentos e animações não
  essenciais.

Movimento comunica mudança de estado; não deve manter elementos pulsando durante
a leitura.

## Acessibilidade

- largura mínima suportada: 320 px;
- alvo de toque mínimo: 44 px;
- foco visível dourado;
- link “Ir para o conteúdo” no shell;
- etapas e salvamentos anunciados com `aria-live`;
- ícones decorativos usam `aria-hidden`;
- dialogs precisam de Escape, contenção de foco e retorno ao acionador;
- nenhum estado depende somente de cor;
- textos sobre dourado usam obsidiana; dourado escuro é usado como texto em
  superfície clara.

Antes da beta, validar manualmente em 320, 390 e 430 px, zoom de 200%, teclado e
ao menos um leitor de tela. A verificação visual automatizada não substitui esse
gate humano.

## Direção de conteúdo

- linguagem serena, direta e sem promessa de resultado espiritual;
- progresso sem ranking, punição ou culpa;
- paywall apenas quando a pessoa escolhe algo identificado como Premium;
- landing descreve somente recursos implementados;
- imagens e textos só entram depois de autoria, fonte, direitos e revisão.
