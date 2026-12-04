/**
 * The Portuguese prose for each case, keyed by the same slug as cases.js.
 *
 * Only what a reader sees lives here. Everything structural — media files and
 * their placements, outcome figures, years, slugs — stays in cases.js and is
 * merged in at build time, so the two languages cannot drift apart and leave a
 * figure pointing at a chapter that exists in one of them and not the other.
 *
 * A case missing from this file falls back to English, with the build printing
 * which ones. That is how a translation ships one case at a time.
 *
 * On vocabulary: the anglicisms Brazilian product designers actually use are
 * kept — product design, landing page, handoff, cashback, design system. The
 * alternative reads like a translation rather than like someone writing.
 */

export const CASES_PT = {
  'uniclass-card-first-acquisition': {
    title: 'Aquisição Uniclass pelo cartão',
    headline: 'Uma jornada, dois produtos',
    description:
      'Elevar a conversão de abertura de conta no Itaú Uniclass começando pelo cartão de crédito que as pessoas vinham procurar, e segurando os clientes que uma recusa no premium teria perdido.',
    tag: 'Product design',
    discipline: 'Product design',
    role: 'Product designer sênior',
    duration: '3 semanas',

    whatWeDid: [
      'Auditoria da jornada e análise de sessões reais no FullStory',
      'Workshop de dores e hipóteses',
      'Design de interação e conteúdo, com uma oferta alternativa para perfis recusados',
    ],

    // No outcomes: the case does not carry figures any more.

    overview: [
      'O briefing era aumentar a conversão de abertura de conta no Uniclass, o segmento de renda média do Itaú. Entramos pelo cartão de crédito, que é o que as pessoas procuram, e a conta vinha junto, com uma oferta reserva para quem não passasse no premium.',
      'Gravações de sessão e dados de funil mostraram três quedas: a landing page, a tela final de oferta e a de retomada no app. Todas descreviam o processo do banco em vez do motivo que levou o cliente até ali.',
    ],

    takeaways: [
      {
        title: 'Vender o motivo, não o processo',
        body: [
          'As sessões mostravam gente saindo antes de decidir que valia começar. Então a página soma os benefícios: um valor mensal que se abre em cashback, programa de pontos e anuidade isenta. A promessa vira um número que dá para conferir.',
        ],
      },
      {
        title: 'Uma recusa que não perde o cliente',
        body: [
          'O cartão alternativo só aparece depois da análise de crédito, então se lê como oferta aprovada e não como reserva. A sequência diz o não uma vez, direto, e gasta o resto da tela no que o cliente pode ter.',
        ],
      },
      {
        title: 'A estrutura rendeu mais que o estilo',
        body: [
          'Desenhei versões da estética de banco digital à voz tradicional do banco. A diretoria escolheu a conservadora, e os resultados vieram mesmo assim. O ganho estava na ordem da jornada e nas palavras de cada tela, não no estilo.',
        ],
      },
    ],

    notes: [
      {
        title: 'No que virou',
        body: 'O chassi que eu criei para esta página virou o padrão para todas as landing pages de abertura de conta e de contratação de cartão do banco.',
      },
      {
        title: 'Trabalho adjacente',
        body: 'Estudos para a landing page do Personnalité. O resultado do Uniclass ganhou esse briefing.',
      },
    ],

    getInTouch: {
      text: 'Quer a versão longa? Dá uma conversa melhor do que uma página.',
      button: 'Me pergunta sobre isso',
    },

    // Alt text and captions, keyed by file name rather than by position:
    // reordering the media in cases.js then cannot silently reassign a
    // description to the wrong clip.
    media: {
      '01-benefits-and-savings.jpg': {
        alt: 'Dois celulares: a landing page abrindo com os benefícios do cartão, e o painel de economia somando cashback, programa de pontos e anuidade isenta num total mensal',
      },
      '06-decline-to-signature.mp4': {
        alt: 'A sequência de recusa, indo do não até o cartão alternativo e seu limite',
      },
      '05-black-approval.mp4': {
        alt: 'A tela de aprovação do cartão premium, mostrando o limite aprovado',
      },
      '03-walkthroughs.mp4': {
        alt: 'Dois percursos pela mesma landing page em duas direções de design, a versão A à esquerda e a versão B à direita',
        caption: 'Versão A à esquerda, B à direita. As duas foram para teste A/B.',
      },
      '07-personnalite-studies.mp4': {
        alt: 'Estudos para a landing page do Itaú Personnalité',
        caption:
          'Um projeto separado, para o Itaú Personnalité, briefado depois que a página do Uniclass funcionou.',
      },
    },
  },

  'selecao-de-premios': {
    // The campaign name is the campaign's name — it does not get translated
    // into English either, and the English page already carries it as is.
    title: 'Seleção de Prêmios',
    headline: 'Uma mecânica de prêmio que tinha que parecer banco, não aposta',
    description:
      'Uma mecânica de prêmios da Copa dentro do programa de relacionamento do Itaú: giros semanais e missões feitos para recompensar o cliente, nunca para parecer uma aposta.',
    tag: 'Gamification',
    discipline: 'Product design',
    role: 'Product designer sênior',
    duration: 'Campanha de 12 semanas',

    whatWeDid: [
      'Design da mecânica do jogo, com produto, engenharia e a empresa parceira dos sorteios',
      'Design de interação e de conteúdo do giro, das missões e dos prêmios',
      'Coordenação com jurídico, marketing e engenharia',
    ],

    outcomes: [
      'Clientes inscritos na campanha',
      'Desses, novos no Minhas Vantagens',
      'Giros de prêmio executados',
      'Missões concluídas',
      'Taxa de conversão de adesão à campanha',
      'Chamados de atendimento na campanha inteira, baixo atrito para o volume',
    ],

    overview: [
      'Para a Copa de 2026, o Itaú fez uma campanha dentro do Minhas Vantagens, com o Ronaldo como cara dela. Missões semanais davam números da sorte e giros, que colocavam o cliente em prêmios instantâneos e sorteios, até um milhão de reais em barras de ouro.',
      'Uma roleta com prêmio dourado parece jogo de azar. Aqui ela tinha que parecer um banco recompensando os próprios clientes: ninguém apostava nada, todo cliente ganhava um número da sorte só por ser cliente, e o visual ficou perto da voz do banco.',
    ],

    takeaways: [
      {
        title: 'Recompensar, nunca apostar',
        body: [
          'Ninguém podia perder nada. As chances eram ganhas fazendo coisas, nunca compradas. Isso fez mais pela confiança do que qualquer reforço visual, e deixou cada tela mais fácil de escrever, porque não havia perda para explicar.',
        ],
      },
      {
        title: 'Emprestado de jogos, não de cassinos',
        body: [
          'Ritmo semanal, recompensa imediata e uma progressão mais lenta por baixo é o que faz as pessoas voltarem a um jogo. Nível mais alto no programa dava mais números da sorte, então o cliente antigo via a relação com o banco nas próprias chances.',
          'Lançar para a base inteira gerou um pico, e a plataforma aguentou. A adesão veio cerca de dez vezes acima do benchmark interno anterior.',
        ],
      },
    ],

    whatMadeItWork: [
      'Reaproveitamos a solução LE3, feita para campanhas de parceiros',
      'Dados de missão quase em tempo real via Kafka',
      'Um programa de resiliência da plataforma antes do lançamento',
    ],

    media: {
      '01-main.png': {
        alt: 'Key visual da campanha Seleção de Prêmios — o lockup da promoção e “São experiências e prêmios fenomenais”, com Ronaldo e as cinco estrelas',
      },
      '02-campaign-home.png': {
        alt: 'Home da campanha com o giro disponível, a contagem regressiva para o sorteio final e a explicação do programa',
        caption: 'Home da campanha: o seu giro, a contagem para o sorteio final e o programa.',
      },
      '03-spin-and-draws.png': {
        alt: 'O giro de prêmio e a tela que mostra em quais sorteios o cliente está concorrendo',
        caption: 'O giro e os números da sorte já conquistados.',
      },
      '05-progression.png': {
        alt: 'Nível e progresso no programa, e a próxima atividade recomendada',
        caption: 'Nível no programa e o próximo passo.',
      },
      '04-how-it-works.png': {
        alt: 'Como a mecânica funciona, explicada dentro do próprio fluxo, e os sorteios principais',
        caption: 'Como a mecânica funciona, explicada no próprio fluxo.',
      },
    },
  },

  'retiree-hub': {
    title: 'Hub do Aposentado',
    headline: 'Um espaço único para os benefícios financeiros',
    description:
      'Um espaço dentro do app do Itaú onde aposentados vinculam e acompanham benefícios do INSS, pensões e auxílios em um lugar só, em vez de espalhados por canais diferentes.',
    tag: 'Banking',
    discipline: 'Product design',
    role: 'Product designer',

    whatWeDid: [
      'Pesquisa com clientes aposentados',
      'Arquitetura de informação e design de interação',
      'Design de conteúdo da solicitação e dos estados de espera',
    ],

    // No outcomes: the case does not carry figures any more.

    overview: [
      'Um espaço no app do Itaú onde o aposentado vincula e acompanha seus benefícios em um lugar só. Ele costuma ter aposentadoria do INSS, pensões e auxílios em canais diferentes, cada um com datas próprias. Não saber o que entra e quando é uma preocupação constante.',
      'Juntamos tudo numa visão clara, com um caminho fácil para adicionar, consultar e atualizar cada benefício.',
    ],

    takeaways: [
      {
        title: 'Um número que ninguém decorou',
        body: [
          'O fluxo depende de um número de benefício de dez dígitos num cartão que pouca gente olha. Um passo a passo para achá-lo no app do governo fica a um toque do campo, e dá para sair e voltar sem perder o que foi digitado.',
        ],
      },
      {
        title: 'Ninguém tem exatamente um benefício',
        body: [
          'A primeira versão presumia um benefício por pessoa. Os chamados mostraram que pensões e aposentadorias se acumulam, muitas vezes entre familiares. O seletor virou múltipla escolha, e cada cartão mostra o último pagamento e o beneficiário, que é como as pessoas distinguem um benefício do outro.',
        ],
      },
      {
        title: 'Dizer “aguarde” sem perder ninguém',
        body: [
          'O INSS pode levar até quatro meses para responder, então um spinner seria mentira. A linha do tempo nomeia cada etapa, data as que já aconteceram e dá um limite para a próxima.',
        ],
      },
    ],

    media: {
      '01-hero.png': { alt: 'O hub de benefícios do INSS dentro do app do Itaú' },
      '06-why-bother.png': {
        alt: 'Os benefícios de vincular um benefício à conta Itaú',
        caption: 'Por que vincular um benefício.',
      },
      'step-by-step-scroll.mp4': {
        alt: 'A página do passo a passo rolando do título até o botão que abre o app Meu INSS, pelos três passos para achar o número do benefício',
        caption: 'O passo a passo para achar o número, do primeiro passo até o botão.',
      },
      '03-multi-select.png': {
        alt: 'Seletor de múltiplos benefícios e a tela de detalhe de um benefício',
        caption: 'Escolhendo vários benefícios, e o detalhe de um deles.',
      },
      '07-status-timeline.png': {
        alt: 'A linha do tempo do status da solicitação',
        caption: 'A linha do tempo do status.',
      },
    },
  },

  'atm-accessibility': {
    title: 'Redesenho do caixa eletrônico',
    headline: 'Reconstruir o caixa eletrônico e seu design system em torno da acessibilidade',
    description:
      'O redesenho completo da rede de caixas eletrônicos do Itaú e o design system construído para ela, para clientes que não conseguem ler a tela, enxergá-la ou mirar com precisão.',
    tag: 'Design system',
    discipline: 'Product design, design systems',
    role: 'Product designer sênior',
    duration: 'Mais de um ano',

    whatWeDid: [
      'Pesquisa de campo e sessões de laboratório com clientes idosos e com deficiência',
      'Redesenho das telas do terminal, com um design system construído para ele',
      'Especificação de acessibilidade, jornadas de voz e handoff',
    ],

    outcomes: [
      'De aumento no NPS da experiência no caixa eletrônico',
      'Tempo mediano para concluir uma transação',
      'Cada jornada desenhada duas vezes, uma na tela e uma em voz',
    ],

    overview: [
      'O redesenho dos caixas eletrônicos do Itaú, com um design system novo feito para eles. O caixa é usado em pé, muitas vezes na rua e com pressa: por pessoas com baixa visão ou mobilidade reduzida, pessoas que não sabem ler e clientes idosos com fila atrás.',
      'O terminal antigo era uma parede de opções de mesmo peso, com a informação importante no menor texto, e não rodava leitor de tela. A pesquisa mostrou que ninguém lê num caixa: as pessoas se orientam por forma, cor, posição e tato. Cortamos opções por tela, aumentamos alvos e contraste, pusemos ícones junto das palavras e deixamos as mesmas três saídas sempre no mesmo lugar. O banco também construiu a própria camada de áudio, e cada jornada foi desenhada duas vezes: na tela e em voz.',
    ],

    takeaways: [
      {
        title: 'Ninguém lê num caixa eletrônico',
        body: [
          'Visitas a agências e sessões de laboratório com clientes idosos, cegos, com deficiência motora e que não sabem ler apontaram para o mesmo lugar: ninguém lê a tela com gente esperando atrás. As pessoas varrem por forma, cor e posição, e confirmam com as mãos.',
          'Por isso o texto pequeno que carregava a informação importante saiu, os números que importam ficaram grandes e cada restrição é escrita em palavras, em vez de insinuada por um botão desabilitado.',
        ],
      },
      {
        title: 'Complexidade não precisa de mais etapas',
        body: [
          'Dividir limite de crédito entre cartões é a coisa mais difícil que o cliente faz no caixa. Cabe numa tela: origem à esquerda, destino à direita, limites lado a lado, e um botão de confirmar que fica inativo até haver algo a confirmar.',
        ],
      },
      {
        title: 'Um sistema feito para ser construído',
        body: [
          'O sistema reaproveita os tokens do app do banco, para o terminal não virar uma ilha. O que mudou veio do contexto: texto e áreas de toque maiores para uma tela à distância de um braço, mais contraste para o reflexo, menos opções e as mesmas três âncoras no rodapé de toda tela.',
          'Os desenvolvedores receberam o sistema e uma especificação de acessibilidade, que é o que decide se isso sobrevive ao desenvolvimento.',
        ],
      },
    ],

    whatMadeItWork: [
      'Nenhum leitor de tela rodava nas máquinas, então o banco construiu a própria camada de áudio',
      'Os desenvolvedores receberam duas especificações por jornada, telas e voz',
    ],

    media: {
      '02-payment-input.png': {
        alt: 'A tela de valor do pagamento, com teclado na tela e o valor do boleto mostrado como referência',
        caption: 'O valor pago fica abaixo do campo, então conferir não custa nada.',
      },
      '07-limit-split.png': {
        alt: 'Divisão de limite de crédito entre dois cartões',
        caption: 'Uma tela, uma decisão, os dois lados da transferência à vista.',
      },
      '06-spec-spacing.png': {
        alt: 'Espaçamentos anotados na tela de confirmação de pagamento usando os tokens do design system',
        caption: 'Espaçamento em tokens compartilhados, para terminal e app medirem do mesmo jeito.',
      },
      '03-date-picker.png': {
        alt: 'Escolha de data de vencimento no fluxo de renegociação',
        caption: 'Datas indisponíveis ficam em cinza, e a data escolhida é repetida por extenso.',
      },
    },
  },

  'minhas-vantagens-console': {
    title: 'Console do Minhas Vantagens',
    headline: 'O gerente que precisava perguntar ao cliente',
    description:
      'Um console interno que dá ao gerente de agência do Itaú a mesma visão do programa de relacionamento que o cliente tem, mais os motivos de um nível perdido.',
    tag: 'Product design',
    discipline: 'Product design',
    role: 'Product designer sênior',

    whatWeDid: [
      'Discovery com gerentes de agência',
      'Arquitetura de informação e design de interação',
      'Design de conteúdo para os motivos de um passo perdido ou ganho',
    ],

    outcomes: [
      'Acessos ao histórico de passos, cerca de 2,3 mil por dia',
      'Tempo que uma resposta podia levar, agora dada na hora',
      'Horas de atendimento desoneradas em 2026',
    ],

    overview: [
      'Um console interno que mostra ao gerente de agência onde o cliente está no Minhas Vantagens. Antes dele, o gerente não via o programa e precisava pedir ao cliente que explicasse por que um benefício sumiu.',
    ],

    takeaways: [
      {
        title: 'A pergunta estava apontada para o lado errado',
        body: [
          'Um cliente pergunta o que aconteceu com o nível dele, e o gerente só tem o que o cliente lembra. O console dá ao gerente a mesma imagem que o cliente vê, mais os motivos.',
        ],
      },
      {
        title: 'Perda é a parte sobre a qual se pergunta',
        body: [
          'Ele começa pelo risco: passos perdidos e um aviso quando o cliente está perto de cair de nível. O histórico filtra passos perdidos, mudanças de regra e de segmento, os eventos pelos quais o cliente chega irritado.',
        ],
      },
      {
        title: 'Um programa abstrato precificado em passos',
        body: [
          'Cada produto mostra quanto vale, e os de acúmulo mostram um número contra um limite. O programa vira uma conversa concreta na mesa.',
        ],
      },
    ],

    notes: [
      {
        title: 'Reconhecimento',
        body: 'A plataforma Minhas Vantagens ficou em primeiro lugar em impacto e design no prêmio Itubers Transformam, do Itaú.',
      },
    ],

    getInTouch: {
      text: 'Quer a versão longa? Dá uma conversa melhor do que uma página.',
      button: 'Me pergunta sobre isso',
    },
  },

  'mercado-play-recommendations': {
    title: 'Indicações no Mercado Play',
    headline: 'Nenhuma indicação de quem você confia se perde',
    description:
      'Um projeto de estudo sobre o Mercado Play: dar às indicações de amigos e família um lugar no app, da sugestão até o retorno.',
    tag: 'Projeto de estudo',
    discipline: 'Product design',
    role: 'Product designer',

    compare: {
      labelBefore: 'Antes',
      labelAfter: 'Depois',
      alt: 'A home do Mercado Play',
      caption:
        'Antes e depois: sem divisão por preço, destaque menor e a primeira fileira pessoal visível sem rolar.',
    },

    whatWeDid: [
      'Recorte do problema, benchmark e crítica do app atual',
      'Arquitetura de informação e design em alta fidelidade no Figma',
      'Protótipo navegável e plano de validação',
    ],

    overview: [
      'Um projeto de estudo sobre o Mercado Play, o streaming gratuito e com anúncios do Mercado Livre. A pergunta: como o app poderia aproveitar as indicações que as pessoas já trocam com amigos e família?',
      'Hoje a home divide o catálogo por preço e nada nela é pessoal. Compartilhar manda um link solto e nada volta. As pessoas indicam filmes o tempo todo, no WhatsApp e no almoço de domingo, e a indicação se perde no caminho. O projeto cabe numa frase: nenhuma indicação de quem você confia se perde.',
    ],

    takeaways: [
      {
        title: 'Um lugar para a indicação chegar',
        body: [
          'Os streamings tratam compartilhar como saída: um link solto e nada para quem recebe. Aqui, Indicar fica ao lado de Salvar. Você escolhe pessoas, escreve uma frase se quiser e envia pelo app ou pelo WhatsApp. O título chega com quem indicou e o que disse, e fica identificado em Meu Play.',
        ],
      },
      {
        title: 'Um título que ninguém lembra',
        body: [
          'O pai do Andrés indica filmes descrevendo: “aquele do Nolan sobre a bomba”. Andrés acaba no Google. Por isso a busca aceita um print da conversa, lê no aparelho, acha o título e oferece Assistir e Salvar. A imagem é descartada e só o título fica.',
        ],
      },
      {
        title: 'Um motivo para quem indica voltar',
        body: [
          'A pergunta arriscada era por que alguém indicaria pelo app e não pelo WhatsApp. A resposta é o que o WhatsApp não dá: saber que o outro assistiu. A aba Amigos mostra “Andrés assistiu Interestelar”, com a reação dele e uma resposta de um toque.',
          'Esse retorno é a premissa mais arriscada, então eu testaria primeiro: uma porta falsa que troca Compartilhar por Indicar, depois um teste A/B de sessões por usuário.',
        ],
      },
    ],

    notes: [
      {
        title: 'O que eu cortei',
        body: 'Assistir junto em tempo real: Disney+ e Prime Video encerraram o deles por pouco uso, então virou um convite com data na fase 2. A atividade dos amigos em tempo real saiu, porque o que alguém assiste é mais íntimo do que o que ouve.',
      },
      {
        title: 'Como trabalhei',
        body: 'A IA acelerou pesquisa, produção e crítica. O recorte, o escopo e as decisões de desenho foram meus, e cada número foi checado na fonte.',
      },
    ],

    prototype: {
      title: 'Protótipo navegável do fluxo de indicações do Mercado Play',
      caption:
        'Indique um filme, abra um título indicado, encontre um filme por print e veja em Amigos quem assistiu.',
      open: 'Abrir em tela cheia',
    },

    getInTouch: {
      text: 'Posso te contar as decisões por trás dessas telas.',
      button: 'Me pergunta sobre isso',
    },

    media: {
      '01-home.jpg': {
        alt: 'Home do Mercado Play no tema escuro, com uma fileira de títulos indicados por quem você conhece, cada pôster marcado com o avatar do amigo',
      },
      '02-recommend.jpg': {
        alt: 'Página de um título com Salvar e Indicar abaixo do play, e a tela de indicar com contatos recentes, uma frase opcional e dois jeitos de enviar',
        caption: 'Indicar fica ao lado de Salvar: escolha pessoas, escreva uma frase e envie pelo app ou WhatsApp.',
      },
      '05-saved-with-origin.jpg': {
        alt: 'Um título indicado abrindo com a frase do Andrés, e Meu Play filtrado pelos indicados, cada um com quem indicou e quando',
        caption: 'O título chega com quem indicou e o que disse.',
      },
      '03-print-search.jpg': {
        alt: 'A busca lendo no aparelho o print de uma conversa e depois oferecendo o filme encontrado com Assistir e Salvar',
        caption: 'O print de uma conversa vira um título salvo, lido no aparelho e descartado.',
      },
      '04-feedback.jpg': {
        alt: 'A aba Amigos com um aviso de que o Andrés assistiu o filme indicado, a reação dele e uma resposta',
        caption: 'A aba Amigos: o que você indicou, quem assistiu e uma resposta de um toque.',
      },
    },
  },
};
