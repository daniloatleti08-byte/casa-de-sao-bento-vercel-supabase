// Conteúdos originais de demonstração. Todos marcados como exemplo.
// Passagens bíblicas usam paráfrases identificadas, sem traduções protegidas.

export const CATEGORIES = [
  { id: 'manha', label: 'Orações da manhã' },
  { id: 'noite', label: 'Orações da noite' },
  { id: 'gratidao', label: 'Gratidão' },
  { id: 'protecao', label: 'Proteção' },
  { id: 'familia', label: 'Família' },
  { id: 'saude', label: 'Saúde' },
  { id: 'trabalho', label: 'Trabalho' },
  { id: 'financeira', label: 'Vida financeira' },
  { id: 'ansiedade', label: 'Ansiedade e preocupação' },
  { id: 'esperanca', label: 'Esperança' },
  { id: 'perdao', label: 'Perdão' },
  { id: 'relacionamentos', label: 'Relacionamentos' },
  { id: 'salmos', label: 'Salmos' },
  { id: 'terco', label: 'Terço' },
  { id: 'novenas', label: 'Novenas' },
  { id: 'rapidas', label: 'Orações rápidas' },
];

// 20 orações originais de demonstração
export const PRAYERS = [
  { id: 'p1', title: 'Entrega da manhã', category: 'manha', premium: false, minutes: 2, situations: ['constancia'], body: 'Senhor, ao começar este dia eu o coloco em Tuas mãos. Que meus pensamentos, palavras e ações sejam guiados por Ti. Ajuda-me a viver com atenção e bondade. Amém.' },
  { id: 'p2', title: 'Confiança diante das preocupações', category: 'ansiedade', premium: false, minutes: 3, situations: ['preocupado', 'medo'], body: 'Deus de paz, eu trago diante de Ti aquilo que me pesa. Não preciso carregar tudo sozinho. Ensina-me a respirar, a confiar e a entregar cada preocupação, um pouco de cada vez. Amém.' },
  { id: 'p3', title: 'Gratidão pelo dia', category: 'gratidao', premium: false, minutes: 2, situations: ['agradecido'], body: 'Obrigado, Senhor, pelas pequenas coisas que muitas vezes passam despercebidas: o ar, o alimento, as pessoas ao meu redor. Que meu coração aprenda a reconhecer o bem. Amém.' },
  { id: 'p4', title: 'Oração pela família', category: 'familia', premium: false, minutes: 3, situations: ['familia'], body: 'Senhor, abençoa cada pessoa da minha família. Onde há distância, traz reconciliação; onde há cansaço, traz descanso; onde há amor, faz crescer ainda mais. Amém.' },
  { id: 'p5', title: 'Esperança que não se apaga', category: 'esperanca', premium: false, minutes: 3, situations: ['desanimado', 'triste'], body: 'Nos dias em que tudo parece cinza, lembra-me, Senhor, que a manhã sempre volta. Renova minhas forças e ajuda-me a dar o próximo passo, mesmo pequeno. Amém.' },
  { id: 'p6', title: 'Proteção para o caminho', category: 'protecao', premium: false, minutes: 2, situations: ['medo', 'protecao'], body: 'Guarda-me, Senhor, e a quem amo. Que a Tua presença nos acompanhe na saída e no retorno, no trabalho e no descanso. Em Ti encontro abrigo. Amém.' },
  { id: 'p7', title: 'Sabedoria no trabalho', category: 'trabalho', premium: false, minutes: 3, situations: ['trabalho'], body: 'Concede-me, Senhor, dedicação e honestidade no que faço. Ajuda-me a trabalhar com responsabilidade e a tratar cada pessoa com respeito. Amém.' },
  { id: 'p8', title: 'Serenidade diante das contas', category: 'financeira', premium: false, minutes: 3, situations: ['financeira', 'preocupado'], body: 'Senhor, diante das preocupações com o dinheiro, dá-me sabedoria para decidir, serenidade para não me desesperar e disposição para trabalhar com responsabilidade. Amém.' },
  { id: 'p9', title: 'Exame do dia', category: 'noite', premium: false, minutes: 4, situations: ['constancia'], body: 'Antes de dormir, reviso este dia diante de Ti. Agradeço pelo que foi bom, peço perdão pelas faltas e entrego o amanhã em Tuas mãos. Amém.' },
  { id: 'p10', title: 'Descanso da noite', category: 'noite', premium: false, minutes: 2, situations: ['constancia'], body: 'Senhor, encerro este dia confiando em Ti. Acalma meu coração, afasta a inquietação e concede-me um sono tranquilo e reparador. Amém.' },
  { id: 'p11', title: 'Salmo do pastor (paráfrase)', category: 'salmos', premium: false, minutes: 3, situations: ['medo'], body: 'Paráfrase do Salmo 23: O Senhor cuida de mim como um pastor cuida de suas ovelhas; nada me faltará do que é essencial. Ele me conduz a lugares de descanso e restaura minha alma. Ainda que eu caminhe por vales difíceis, não temerei, pois Tu estás comigo.' },
  { id: 'p12', title: 'Pedido de perdão', category: 'perdao', premium: false, minutes: 3, situations: ['triste'], body: 'Senhor, reconheço minhas falhas sem me condenar. Ajuda-me a pedir perdão com sinceridade e a perdoar quem me feriu, para que meu coração fique leve. Amém.' },
  { id: 'p13', title: 'Por quem amo', category: 'relacionamentos', premium: false, minutes: 3, situations: ['familia'], body: 'Ensina-me, Senhor, a amar com paciência e verdade. Cura o que precisa ser curado nos meus relacionamentos e faz de mim uma presença de paz. Amém.' },
  { id: 'p14', title: 'Pela saúde', category: 'saude', premium: false, minutes: 3, situations: ['saude', 'preocupado'], body: 'Senhor, cuido do corpo e da mente que me confiaste. Dá-me disposição para os cuidados necessários e conforto para quem enfrenta a doença. Amém.' },
  { id: 'p15', title: 'Um minuto de silêncio', category: 'rapidas', premium: false, minutes: 1, situations: ['constancia'], body: 'Fique em silêncio por um momento. Apenas respire e permaneça na presença de Deus, sem pressa, sem palavras.' },
  { id: 'p16', title: 'Oração espontânea', category: 'rapidas', premium: false, minutes: 1, situations: ['constancia'], body: 'Fale com Deus com suas próprias palavras, como se conversa com alguém de confiança. Diga o que está no seu coração agora.' },
  { id: 'p17', title: 'Novena da confiança — dia 1 (Exemplo)', category: 'novenas', premium: true, minutes: 5, situations: ['preocupado'], body: 'Neste primeiro dia, apresente a Deus a intenção que carrega. Peça a graça de confiar, mesmo sem entender todos os caminhos. Reserve um minuto de silêncio ao final.' },
  { id: 'p18', title: 'Terço — mistérios (guia, Exemplo)', category: 'terco', premium: true, minutes: 15, situations: ['constancia'], body: 'Guia para a oração do terço: comece pelo sinal da cruz, siga com as contas de cada dezena e medite em um mistério de cada vez, mantendo o coração sereno.' },
  { id: 'p19', title: 'Gratidão antes de dormir', category: 'gratidao', premium: true, minutes: 2, situations: ['agradecido'], body: 'Antes de fechar os olhos, lembre-se de três coisas boas de hoje e agradeça por cada uma delas. Deus está no detalhe.' },
  { id: 'p20', title: 'Coragem para recomeçar', category: 'esperanca', premium: true, minutes: 3, situations: ['desanimado'], body: 'Senhor, dá-me coragem para recomeçar quantas vezes for preciso. Cada novo dia é uma oportunidade de tentar de novo, com Tua ajuda. Amém.' },
];

// 10 palavras de conforto originais
export const COMFORT_WORDS = [
  'Você não precisa carregar tudo sozinho. Um passo de cada vez já é suficiente por hoje.',
  'A paz não é a ausência de problemas, mas a presença de Deus no meio deles.',
  'Está tudo bem recomeçar. Deus não conta suas quedas, Ele acompanha suas voltas.',
  'Respire. Este momento é seu para descansar em algo maior do que suas preocupações.',
  'Pequenos gestos de fé, feitos com constância, transformam o coração aos poucos.',
  'Você é cuidado, mesmo quando não sente. O amor de Deus não depende do seu desempenho.',
  'O silêncio também é oração. Às vezes basta estar presente.',
  'Não há pressa. A vida espiritual cresce como uma planta, devagar e com cuidado.',
  'Seus medos são bem-vindos aqui. Entregue-os, um a um, sem culpa.',
  'Hoje, agradeça por estar aqui, tentando de novo. Isso já é um ato de fé.',
];

// 10 modelos de rotina
export const ROUTINE_TEMPLATES = [
  { id: 'r1', name: 'Confiança diante das preocupações', goals: ['Paz interior'], feelings: ['Ansioso ou preocupado', 'Com medo'], stepIds: ['prep', 'p2', 'intent', 'silence', 'p5'] },
  { id: 'r2', name: 'Manhã de entrega', goals: ['Criar constância na oração'], feelings: ['Em paz', 'Esperançoso'], moment: 'Ao acordar', stepIds: ['prep', 'p1', 'intent', 'p3'] },
  { id: 'r3', name: 'Gratidão do coração', goals: ['Gratidão'], feelings: ['Agradecido'], stepIds: ['prep', 'p3', 'p19', 'silence'] },
  { id: 'r4', name: 'Esperança que renova', goals: ['Superar um momento difícil'], feelings: ['Desanimado', 'Triste'], stepIds: ['prep', 'p5', 'p20', 'reflection'] },
  { id: 'r5', name: 'Pela família', goals: ['Família'], feelings: [], stepIds: ['prep', 'p4', 'p13', 'intent'] },
  { id: 'r6', name: 'Serenidade financeira', goals: ['Vida financeira', 'Trabalho'], feelings: ['Ansioso ou preocupado'], stepIds: ['prep', 'p8', 'p7', 'silence'] },
  { id: 'r7', name: 'Proteção e paz', goals: ['Proteção'], feelings: ['Com medo'], stepIds: ['prep', 'p6', 'p11', 'reflection'] },
  { id: 'r8', name: 'Noite de descanso', goals: ['Paz interior'], feelings: [], moment: 'Antes de dormir', stepIds: ['prep', 'p9', 'p10', 'silence'] },
  { id: 'r9', name: 'Cuidado com a saúde', goals: ['Saúde'], feelings: [], stepIds: ['prep', 'p14', 'intent', 'reflection'] },
  { id: 'r10', name: 'Reconciliação e perdão', goals: ['Minha fé'], feelings: ['Triste', 'Confuso'], stepIds: ['prep', 'p12', 'p16', 'reflection'] },
];

// Etapas fixas de estrutura
export const STRUCTURAL_STEPS = {
  prep: { title: 'Preparação e respiração', guidance: 'Encontre uma posição confortável. Respire fundo três vezes, soltando o ar devagar.', body: 'Inspire pela contagem de quatro. Segure por um instante. Expire lentamente. Deixe o corpo relaxar e o coração se aquietar.', minutes: 1 },
  intent: { title: 'Intenção pessoal', guidance: 'Apresente a Deus aquilo que está no seu coração hoje.', body: 'Reserve este momento para falar de uma intenção sua — por você, por alguém ou por uma situação. Não há palavras certas ou erradas.', minutes: 1 },
  silence: { title: 'Momento de silêncio', guidance: 'Fique em silêncio, apenas presente.', body: 'Permaneça em silêncio por um minuto. Sem pressa, sem cobranças. Apenas descanse na presença de Deus.', minutes: 1 },
  reflection: { title: 'Reflexão final', guidance: 'Leve uma palavra deste momento para o seu dia.', body: 'O que este momento de oração despertou em você? Escolha uma palavra ou intenção para levar consigo pelo restante do dia.', minutes: 1 },
};
