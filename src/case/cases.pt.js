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
    title: 'Landing pages de aquisição do Itaú',
    headline: 'Um padrão para o banco inteiro',
    description:
      'O novo padrão das landing pages de aquisição de clientes do Itaú: um sistema e um chassi reutilizáveis que os designers do banco usam hoje em todos os segmentos.',
    tag: 'Product design',
    discipline: 'Product design',
    role: 'Product designer',

    whatWeDid: [
      'Redesenho das landing pages de aquisição de clientes do banco, provado primeiro no Uniclass',
      'Um sistema e um chassi reutilizáveis, do design ao desenvolvimento',
      'Auditoria da jornada e análise de sessões reais no FullStory',
    ],

    // No outcomes: the case does not carry figures any more.

    overview: [
      'O Itaú vende conta e cartão para gente muito diferente, e cada landing page era feita por conta própria. Eu redesenhei essas páginas e criei o novo padrão que o banco inteiro usa hoje para aquisição de clientes, em todos os segmentos e para todos os públicos.',
      'O padrão é um sistema e um chassi reutilizáveis, que encurtaram todas as etapas, do design ao desenvolvimento. Os outros designers do banco passaram a montar as páginas deles sobre ele.',
      'O Uniclass foi a primeira página nesse padrão: abertura de conta puxada pelo cartão de crédito que as pessoas vinham procurar. As gravações desta página são dela.',
    ],

    takeaways: [
      {
        title: 'Um sistema, do design ao desenvolvimento',
        body: [
          'Toda landing page nova começava de um arquivo em branco. Eu separei o que todas têm em comum: uma abertura com o produto e onde se cadastrar, os benefícios, o que vem com a conta, as perguntas que as pessoas fazem. Desenhei cada parte uma vez, para servir a qualquer segmento e qualquer público. Uma página nova agora é escolher as partes e escrever o conteúdo.',
          'O chassi leva a mesma estrutura do arquivo de design para o código. Os designers montam as páginas com ele, os desenvolvedores constroem sobre partes que já existem, e o handoff entrega a página como foi desenhada. Ele cobre também a jornada depois da página: no Uniclass, uma recusa vira um cartão alternativo aprovado.',
          'As novas páginas romperam com as antigas duas vezes. No visual: guiadas pelo produto, com os benefícios na frente. Na construção: montadas a partir de um chassi comum.',
        ],
      },
    ],

    notes: [
      {
        title: 'No que virou',
        body: 'O padrão de todas as landing pages de aquisição de clientes do banco, em todos os segmentos e para todos os públicos, usado pelos outros designers da empresa.',
      },
      {
        title: 'Trabalho adjacente',
        body: 'Estudos para o Itaú Personnalité no mesmo sistema.',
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
      '00a-landing-page.mp4': {
        alt: 'A landing page do cartão Uniclass Black no ar, num celular, rolando do topo, com o cartão e o campo de CPF, pelos benefícios do cartão e da conta até as perguntas frequentes.',
      },
      '00b-black-approval.mp4': {
        alt: 'A tela de aprovação num celular: “Parabéns. Seu cartão Uniclass Black foi aprovado.”',
      },
      '06-benefits-and-decline.mp4': {
        alt: 'O carrossel de benefícios e o painel de economia somando cashback, programa de pontos e anuidade isenta num total mensal, ao lado da sequência de recusa indo do não até o cartão alternativo e seu limite',
        caption: 'Os benefícios e a economia, e a recusa que vira outro cartão.',
      },
      '07-personnalite-studies.mp4': {
        alt: 'Estudos para a landing page do Itaú Personnalité',
        caption: 'O mesmo sistema, para o Itaú Personnalité.',
      },
    },
  },

  'selecao-de-premios': {
    // The campaign name is the campaign's name — it does not get translated
    // into English either, and the English page already carries it as is.
    title: 'Seleção de Prêmios',
    headline: 'Uma campanha de prêmios da Copa com o Ronaldo',
    description:
      'Uma mecânica de prêmios da Copa dentro do programa de relacionamento do Itaú: giros semanais e missões que recompensam o cliente pelo que ele já faz, sem nada em jogo.',
    tag: 'Gamification',
    discipline: 'Product design',
    role: 'Product designer',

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
      'Chamados de atendimento na campanha inteira',
    ],

    overview: [
      'Para a Copa de 2026, o Itaú fez uma campanha dentro do Minhas Vantagens, com o Ronaldo como cara dela. Missões semanais davam números da sorte e giros, que colocavam o cliente em prêmios instantâneos e sorteios, até um milhão de reais em barras de ouro.',
      'Uma roleta com prêmio dourado parece jogo de azar. Esta tinha que parecer um banco recompensando os clientes. Ninguém apostava nada, todo cliente ganhava um número da sorte por ser cliente, e o visual ficou perto do próprio banco.',
    ],

    takeaways: [
      {
        title: 'Nada a perder',
        body: [
          'Toda chance vinha de algo feito no programa. Sem perda para explicar, cada tela ficou mais curta e mais fácil de escrever.',
        ],
      },
      {
        title: 'Um ritmo semanal',
        body: [
          'As missões renovavam toda semana, o giro pagava na hora e o nível no programa subia devagar por baixo. Nível mais alto dava mais números da sorte, então o cliente antigo tinha mais chances.',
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
      '02-campaign-home-1.webp': { alt: 'Home da campanha com o giro disponível e um giro extra para ganhar' },
      '02-campaign-home-2.webp': { alt: 'A contagem para o sorteio final de R$ 1 milhão em barras de ouro' },
      '02-campaign-home-3.webp': { alt: 'A explicação do programa: quanto mais o cliente faz com o Itaú, mais o Minhas Vantagens devolve' },
      '02-campaign-home.png': {
        alt: 'Home da campanha com o giro disponível, a contagem regressiva para o sorteio final e a explicação do programa',
        caption: 'Home da campanha: o seu giro, a contagem para o sorteio final e o programa.',
      },
      '03-spin-and-draws-1.webp': { alt: 'O giro de prêmios, pronto para girar' },
      '03-spin-and-draws-2.webp': { alt: 'Os sorteios em que o cliente está concorrendo' },
      '03-spin-and-draws.png': {
        alt: 'O giro de prêmio e a tela que mostra em quais sorteios o cliente está concorrendo',
        caption: 'O giro e os números da sorte já conquistados.',
      },
      '05-progression-1.webp': { alt: 'Nível e progresso no programa' },
      '05-progression-2.webp': { alt: 'A próxima atividade recomendada' },
      '05-progression.png': {
        alt: 'Nível e progresso no programa, e a próxima atividade recomendada',
        caption: 'Nível no programa e o próximo passo.',
      },
      '04-how-it-works-1.webp': { alt: 'Como funcionam os prêmios instantâneos, explicado no próprio fluxo' },
      '04-how-it-works-2.webp': { alt: 'Os sorteios principais: R$ 1 milhão em barras de ouro e uma viagem com o Ronaldo' },
      '04-how-it-works.png': {
        alt: 'Como a mecânica funciona, explicada dentro do próprio fluxo, e os sorteios principais',
        caption: 'Como a mecânica funciona, explicada no próprio fluxo.',
      },
    },
  },

  'retiree-hub': {
    title: 'Hub do Aposentado',
    headline: 'Todos os benefícios num lugar só',
    description:
      'Um espaço dentro do app do Itaú onde aposentados vinculam e acompanham benefícios do INSS, pensões e auxílios em um lugar só.',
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
      'Um espaço no app do Itaú onde o aposentado vincula e acompanha seus benefícios em um lugar só. Ele costuma ter aposentadoria do INSS, pensões e auxílios em canais diferentes, cada um com datas próprias. Raramente ele sabe o que entra, nem quando.',
      'O hub lista todos os benefícios numa tela, onde cada um pode ser vinculado, consultado e atualizado.',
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
      '06-why-bother-1.webp': { alt: 'Por que vincular um benefício à conta Itaú: consignado, pontos no Minhas Vantagens, proteção' },
      '06-why-bother-2.webp': { alt: 'O campo que pede o número do benefício' },
      '06-why-bother.png': {
        alt: 'Por que vincular um benefício à conta Itaú, e o campo que pede o número do benefício',
        caption: 'Por que vincular um benefício, e onde vai o número.',
      },
      'step-by-step-scroll-1.mp4': { alt: 'A página do passo a passo rolando pelos três passos para achar o número do benefício' },
      'step-by-step-scroll-2.webp': { alt: 'A tela seguinte, em que o aposentado escolhe quais benefícios receber' },
      'step-by-step-scroll.mp4': {
        alt: 'A página do passo a passo rolando pelos três passos para achar o número do benefício, ao lado da tela seguinte, em que o aposentado escolhe quais benefícios receber',
        caption: 'Achando o número, e o seletor que vem depois.',
      },
      '07-status-timeline-1.webp': { alt: 'O detalhe de um benefício: último pagamento, próxima data de pagamento e número do benefício' },
      '07-status-timeline-2.webp': { alt: 'O status do pedido de vínculo, aguardando o INSS' },
      '07-status-timeline.png': {
        alt: 'A tela de detalhe de um benefício e o status do pedido de vinculação',
        caption: 'O detalhe de um benefício, e em que pé está o pedido.',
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
    role: 'Product designer',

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
      'Ele dá ao gerente a mesma imagem que o cliente vê, mais os motivos. Começa pelo risco, com um aviso quando o cliente está perto de cair de nível, e cada produto mostra quanto vale em passos.',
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
      'Um projeto de estudo sobre o Mercado Play, o streaming gratuito e com anúncios do Mercado Livre. Ele investiga como o app poderia aproveitar as indicações que as pessoas já trocam com amigos e família.',
      'Hoje a home divide o catálogo por preço e nada nela é pessoal. Compartilhar manda um link solto e nada volta. As pessoas indicam filmes o tempo todo, no WhatsApp e no almoço de domingo, e a indicação se perde no caminho.',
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
          'Por que indicar pelo app? Porque o app avisa quando o outro assistiu. A aba Amigos mostra “Andrés assistiu Interestelar”, com a reação dele e uma resposta de um toque.',
          'Essa é a premissa mais arriscada, então eu testaria primeiro: uma porta falsa que troca Compartilhar por Indicar, depois um teste A/B de sessões por usuário.',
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
      '02-recommend-1.webp': { alt: 'Página de um título com Salvar e Indicar abaixo do play' },
      '02-recommend-2.webp': { alt: 'A tela de indicar com contatos recentes, uma frase opcional e dois jeitos de enviar' },
      '02-recommend.jpg': {
        alt: 'Página de um título com Salvar e Indicar abaixo do play, e a tela de indicar com contatos recentes, uma frase opcional e dois jeitos de enviar',
        caption: 'Indicar fica ao lado de Salvar: escolha pessoas, escreva uma frase e envie pelo app ou WhatsApp.',
      },
      '05-saved-with-origin-1.webp': { alt: 'Um título indicado abrindo com a frase do Andrés' },
      '05-saved-with-origin-2.webp': { alt: 'Meu Play filtrado pelos títulos indicados, cada um com quem mandou e quando' },
      '05-saved-with-origin.jpg': {
        alt: 'Um título indicado abrindo com a frase do Andrés, e Meu Play filtrado pelos indicados, cada um com quem indicou e quando',
        caption: 'O título chega com quem indicou e o que disse.',
      },
      '03-print-search-2.webp': { alt: 'A busca oferecendo o filme que achou no print de uma conversa, com Assistir e Salvar' },
      '03-print-search.jpg': {
        alt: 'A busca lendo no aparelho o print de uma conversa e depois oferecendo o filme encontrado com Assistir e Salvar',
        caption: 'O print de uma conversa vira um título salvo, lido no aparelho e descartado.',
      },
      '04-feedback-1.webp': { alt: 'A aba Amigos com um aviso de que o Andrés assistiu ao filme indicado' },
      '04-feedback-2.webp': { alt: 'A aba Amigos: indicações enviadas, quem assistiu e uma resposta com um toque' },
      '04-feedback.jpg': {
        alt: 'A aba Amigos com um aviso de que o Andrés assistiu o filme indicado, a reação dele e uma resposta',
        caption: 'A aba Amigos: o que você indicou, quem assistiu e uma resposta de um toque.',
      },
    },
  },
};
