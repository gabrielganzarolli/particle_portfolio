/**
 * ============================================================================
 * Case content. One object per case; the page templates read from here, so a
 * case can be edited without touching layout code.
 *
 * Structure of a case:
 *   slug        URL segment; must match the filename in /work
 *   hidden      true keeps the case off the site (no page, not in any list);
 *               the content stays here so it can come back by deleting the flag
 *               (no case is hidden right now)
 *   index       the "01" shown in the list and hero
 *   title       project name
 *   headline    one-line statement of what the work achieved
 *   year, discipline, role — the meta row
 *   whatWeDid   flat list of disciplines
 *   outcomes    big numerals: { prefix, value, unit, caption }
 *   overview    array of paragraphs
 *   quote       { text, name, role } — optional
 *   takeaways   numbered chapters, each with sections
 * ============================================================================
 */

export const CASES = [

  {
    slug: 'selecao-de-premios',
    // Social/search description. 120-160 chars, drawn from this page's own
    // content rather than boilerplate.
    description:
      'A World Cup prize mechanic inside Itaú\'s relationship programme: weekly spins and missions that reward customers for what they already do, with nothing staked.',
    index: '02',
    title: 'Seleção de Prêmios',
    headline: 'A World Cup prize campaign with Ronaldo',
    tag: 'Gamification',
    client: 'Itaú Unibanco',
    year: '2026',
    discipline: 'Product design',
    role: 'Product designer',
    // The cover sits beside the headline, as this case had it before the
    // twelve-column grid (renderHtml: .case-hero.is-side).
    heroSide: true,

    // Order is fixed by the brief. Entries whose file is not yet in
    // src/images/selecao-de-premios/ are skipped at render time.
    images: [
      {
        src: '01-main.png',
        alt: 'Seleção de Prêmios campaign key visual — the promotion lockup and “São experiências e prêmios fenomenais”, with Ronaldo and the five stars',
        placement: 'after-cover',
        width: 'full',
      },
      {
        src: '02-campaign-home.png',
        // Each phone cut out on its own (scripts/extract-phones.py).
        size: [780, 1713],
        phones: [
          { src: '02-campaign-home-1.webp', alt: 'Campaign home with the available spin and an extra spin to earn' },
          { src: '02-campaign-home-2.webp', alt: 'The countdown to the final draw for R$1 million in gold bars' },
          { src: '02-campaign-home-3.webp', alt: 'The programme explainer: the more a customer does with Itaú, the more Minhas Vantagens gives back' },
        ],
        alt: 'Campaign home with the available spin, the countdown to the final draw, and the programme explainer',
        caption: 'Campaign home: your spin, the countdown to the final draw, the programme.',
        placement: 'after-overview',
        width: 'full',
      },
      {
        src: '03-spin-and-draws.png',
        // Each phone cut out on its own (scripts/extract-phones.py).
        size: [862, 1826],
        phones: [
          { src: '03-spin-and-draws-1.webp', alt: 'The prize spin, ready to turn' },
          { src: '03-spin-and-draws-2.webp', alt: 'The draws a customer is entered into' },
        ],
        alt: 'The prize spin, and the screen tracking which draws a customer is entered into',
        caption: 'The spin, and the lucky numbers already earned.',
        placement: 'after-takeaway-01',
        width: 'full',
      },
      {
        src: '05-progression.png',
        // Each phone cut out on its own (scripts/extract-phones.py).
        size: [862, 1826],
        phones: [
          { src: '05-progression-1.webp', alt: 'Programme level and progress' },
          { src: '05-progression-2.webp', alt: 'The recommended next activity' },
        ],
        alt: 'Programme level and progress, and the recommended next activity',
        caption: 'Programme level and the next step.',
        placement: 'after-takeaway-02',
        width: 'full',
      },
      // Stands on its own after the chapters rather than under one of them:
      // it illustrated the compliance takeaway, which is gone, so the caption
      // describes what the screen shows instead of arguing the removed point.
      {
        src: '04-how-it-works.png',
        // Each phone cut out on its own (scripts/extract-phones.py).
        size: [862, 1826],
        phones: [
          { src: '04-how-it-works-1.webp', alt: 'How the instant prizes work, explained in the flow itself' },
          { src: '04-how-it-works-2.webp', alt: 'The headline draws: R$1 million in gold bars and a trip with Ronaldo' },
        ],
        alt: 'How the mechanic works, explained in the flow itself, and the headline draws',
        caption: 'How the mechanic works, explained in the flow itself.',
        placement: 'closing',
        width: 'full',
      },
    ],

    whatWeDid: [
      'Game mechanic design with product, engineering and the sweepstake partner',
      'Interaction and content design for the spin, missions and prizes',
      'Coordination with legal, marketing and engineering',
    ],

    // MM = millions, matching the convention used in the source brief.
    outcomes: [
      { value: '4.3', unit: 'MM', caption: 'Customers enrolled in the campaign' },
      { value: '1', unit: 'MM', caption: 'Of those net-new to Minhas Vantagens' },
      { value: '11', unit: 'MM', caption: 'Prize spins executed' },
      { value: '4.6', unit: 'MM', caption: 'Missions completed' },
      { value: '86', unit: '%', caption: 'Campaign opt-in conversion rate' },
      {
        value: '580',
        caption:
          'Support cases in the whole campaign',
      },
    ],

    overview: [
      'For the 2026 World Cup, Itaú ran a campaign inside Minhas Vantagens with Ronaldo as its face. Weekly missions earned lucky numbers and spins, which entered customers into instant prizes and draws, up to a million reais in gold bars.',
      'A spinning wheel with a gold jackpot looks like gambling. This one had to read as a bank rewarding its customers. Nothing was ever staked, every client got a lucky number for being a client, and the visuals stayed close to the bank’s own.',
    ],

    whatMadeItWork: [
      'Reused the LE3 solution built for partner campaigns',
      'Near-real-time mission data over Kafka',
      'A resilience programme ahead of launch',
    ],

    takeaways: [
      {
        index: '01',
        title: 'Nothing to lose',
        sections: [
          {
            body: [
              'Every chance came from something done in the programme. With no loss to explain, every screen was shorter and easier to write.',
            ],
          },
        ],
      },
      {
        index: '02',
        title: 'A weekly rhythm',
        sections: [
          {
            body: [
              'Missions reset every week, the spin paid out on the spot, and the programme level moved slowly underneath. A higher level meant more lucky numbers, so long-time customers had better odds.',
              'Launching to the whole base meant a spike, and the platform held. Enrolment ran about ten times the previous internal benchmark.',
            ],
          },
        ],
      },
    ],
  },


  // ── REAL CASE ────────────────────────────────────────────────────────────
  //   [[ confirmar ]]  `role`. `year` is 2023, as Gabriel set it (the date
  //                    picker in the product shows 10/02/2024).
  //
  //   [[ confirmar ]]  `whatWeDid` was drafted from the overview rather than
  //                    from a brief, so it describes what the screens imply was
  //                    done, not a recorded account of it. Check it before this
  //                    page is used.
  //
  //   [[ confirmar ]]  Outcomes. The block below is staged but commented out:
  //                    there are no measured figures for this case, and the
  //                    Outcomes treatment is a row of large numerals, so empty
  //                    placeholders would render as a broken section rather than
  //                    as an honest gap. Supply the three numbers and uncomment.
  {
    slug: 'minhas-vantagens-console',
    index: '05',
    title: 'Minhas Vantagens console',
    headline: 'The manager who had to ask the client',
    description:
      'An internal console giving Itaú branch managers the same view of the relationship programme their clients see, plus the reasons a level was lost.',
    tag: 'Product design',
    client: 'Itaú Unibanco',
    year: '2023',
    discipline: 'Product design',
    role: 'Product designer',

    // A looping walkthrough in a laptop, composed by
    // scripts/compose-console-laptop.py --plain from the original recording:
    // on the page's colour, no backdrop. The 12.5 fps GIF is smoothed to
    // 50 fps first (scripts/smooth-recording.py) and drawn at twice the size
    // (--scale=2 --fps=50 --crf=20), so it is sharp on a 2x screen; w and h
    // stay the size it is shown at.
    videos: [
      {
        src: 'console-laptop.mp4',
        poster: 'console-laptop.jpg',
        w: 1338,
        h: 924,
        width: 'plain',
        alt: 'A walkthrough of the console on a laptop: the client overview, the step history, and the history filtered by event type and date',
        caption: 'The console end to end: the client overview, then the step history filtered.',
        placement: 'after-overview',
      },
    ],

    whatWeDid: [
      'Discovery with branch managers',
      'Information architecture and interaction design',
      'Content design for the reasons behind a lost or gained step',
    ],

    // Live at last: read off the internal results deck for the platform.
    //
    //   [[ confirmar ]]  The fourth card on that slide reports a drop in
    //                    escalation to second-level support. The figure under
    //                    it is obscured by glare in the photo, so the claim is
    //                    stated without a number rather than guessed at.
    outcomes: [
      { prefix: '+', value: '81', unit: 'K', caption: 'Views of the step history, around 2,300 a day' },
      // Seven days was the ceiling, not the typical wait. "Could take" carries
      // that without the figure needing a ≤, which reads as a spreadsheet, and
      // without the caption turning into measurement-speak.
      { value: '7', unit: 'd', caption: 'What an answer could take, now given at the desk' },
      { value: '12', unit: 'K', caption: 'Hours of support work removed in 2026' },
    ],

    overview: [
      'An internal console that shows a branch manager where a client stands in Minhas Vantagens. Before it, managers couldn’t see the programme and had to ask the client why a benefit was gone.',
      'It gives the manager the same picture the client sees, plus the reasons. It leads with risk, with a warning when a client is close to a downgrade, and each product shows what it is worth in steps.',
    ],

    // Stated plainly and no further: the award's name is known, its categories
    // and criteria are not, and a portfolio is the wrong place to pad a
    // credential with detail nobody checked.
    notes: [
      {
        title: 'Recognition',
        body: 'The Minhas Vantagens platform won first place for impact and design at Itaú’s Itubers Transformam award.',
      },
    ],

    getInTouch: {
      text: 'Want the longer version? That is a better conversation than a page.',
      button: 'Ask me about it',
      href: 'mailto:gabrielganza@gmail.com',
    },
  },



  // ── REAL CASE ────────────────────────────────────────────────────────────
  // Same template and palette as selecao-de-premios. Notes from the brief:
  //
  {
    slug: 'retiree-hub',
    // Social/search description. 120-160 chars, drawn from this page's own
    // content rather than boilerplate.
    description:
      'A space inside the Itaú app where retirees link and manage INSS benefits, pensions and allowances in one place.',
    index: '04',
    title: 'Retiree Hub',
    headline: 'Every benefit in one place',
    tag: 'Banking',
    client: 'Itaú Unibanco',
    year: '2025',
    discipline: 'Product design',
    role: 'Product designer',
    // The cover sits beside the headline (renderHtml: .case-hero.is-side):
    // full width, its one phone came out larger than the capture it shows.
    heroSide: true,

    images: [
      {
        src: '01-hero.png',
        alt: 'The INSS benefits hub inside the Itaú app',
        placement: 'after-cover',
        width: 'full',
      },
      {
        src: '06-why-bother.png',
        // Each phone cut out on its own (scripts/extract-phones.py).
        size: [862, 1890],
        phones: [
          { src: '06-why-bother-1.webp', alt: 'Why link a benefit to the Itaú account: payroll loans, Minhas Vantagens points, protection' },
          { src: '06-why-bother-2.webp', alt: 'The field that asks for the benefit number' },
        ],
        alt: 'Why link a benefit to the Itaú account, and the field that asks for the benefit number',
        caption: 'Why link a benefit, and where the number goes.',
        placement: 'after-overview',
        width: 'full',
      },
      {
        src: '07-status-timeline.png',
        // Each phone cut out on its own (scripts/extract-phones.py).
        size: [862, 1890],
        phones: [
          { src: '07-status-timeline-1.webp', alt: 'A benefit’s detail: last payment, next payment date and benefit number' },
          { src: '07-status-timeline-2.webp', alt: 'The status of the link request, waiting for the INSS' },
        ],
        alt: 'A benefit’s detail screen and the status of its link request',
        caption: 'A benefit’s detail, and where its request stands.',
        placement: 'after-takeaway-03',
        width: 'full',
      },
    ],

    videos: [
      {
        src: 'step-by-step-scroll.mp4',
        // Each phone on its own: the scrolling page as a clip, the picker
        // that stays still as a picture.
        phones: [
          {
            video: 'step-by-step-scroll-1.mp4',
            poster: 'step-by-step-scroll-1.jpg',
            w: 432,
            h: 946,
            alt: 'The step-by-step page scrolling through the three steps for finding the benefit number',
          },
          {
            src: 'step-by-step-scroll-2.webp',
            w: 431,
            h: 945,
            alt: 'The next screen, where the retiree picks which benefits to receive',
          },
        ],
        poster: 'step-by-step-scroll.jpg',
        w: 1700,
        h: 1176,
        alt: 'The step-by-step page scrolling through the three steps for finding the benefit number, next to the screen that follows, where the retiree picks which benefits to receive',
        caption: 'Finding the number, and the picker that follows.',
        placement: 'after-takeaway-01',
      },
    ],

    whatWeDid: [
      'Research with retired customers',
      'Information architecture and interaction design',
      'Content design for the request and its waiting states',
    ],

    // No outcomes block, by request. The renderer drops the whole section when
    // there are none rather than printing a label over empty space.

    overview: [
      'A space in the Itaú app where retirees link and manage their benefits in one place. They often juggle INSS retirement, pensions and allowances across different channels, each with its own dates. They rarely know what arrives, or when.',
      'The hub lists every benefit on one screen, where each one can be linked, checked and updated.',
    ],

    takeaways: [
      {
        index: '01',
        title: 'A number nobody has memorised',
        sections: [
          {
            body: [
              'The flow depends on a ten-digit benefit number on a card people rarely look at. A step-by-step for finding it in the government app sits one tap from the field, and people can leave and come back without losing what they typed.',
            ],
          },
        ],
      },
      {
        index: '02',
        title: 'Nobody has exactly one benefit',
        sections: [
          {
            body: [
              'The first version assumed one benefit per person. Support tickets showed that pensions and retirements stack, often across family members. So the picker is multi-select, and each card shows the last payment and the beneficiary, which is how people tell benefits apart.',
            ],
          },
        ],
      },
      {
        index: '03',
        title: 'Saying “wait” without losing anyone',
        sections: [
          {
            body: [
              'The INSS can take up to four months to answer, so a spinner would be a lie. The timeline names each stage, dates the ones that happened and gives an outer limit for the next.',
            ],
          },
        ],
      },
    ],
  },


  // ── REAL CASE ────────────────────────────────────────────────────────────
  // Transcribed from case-01-uniclass-card-first.md. Everything is a screen
  // recording, except the first figure of the chapters, which is a still. The
  // cover is the live landing page.
  //
  //   [[ confirmar ]]  Which of the two walkthrough directions won the A/B
  //                    test. The caption says only that both were tested.
  {
    slug: 'uniclass-card-first-acquisition',
    // Shown in the clear: `confidential: true` would put every figure behind an
    // opaque cover.
    confidential: false,
    description:
      'The new standard for Itaú’s customer-acquisition landing pages: a reusable system and chassis that the bank’s designers now use for every segment.',
    index: '01',
    // The slug keeps its first name so links to the page do not break; the
    // case is now the bank-wide standard, of which Uniclass was the first page.
    title: 'Itaú acquisition landing pages',
    // Still naming both products, but not as a swap performed on someone.
    // "The card they came for, the account they left with" described the same
    // journey as a bait — which is not what the work was, and not a thing to
    // put at the top of a page. This is the overview's own phrase.
    headline: 'One standard for the whole bank',
    tag: 'Product design',
    client: 'Itaú Unibanco',
    year: '2026',
    discipline: 'Product design',
    role: 'Product designer',

    videos: [
      {
        // The case's main visual, on its own under the header: the landing
        // page as it went live, scrolled top to bottom, in one phone with no
        // backdrop (scripts/compose-case-video.py, '00a-landing-page'). The
        // approval it leads to has its own place after the overview, so the
        // two never compete for attention.
        src: '00a-landing-page.mp4',
        poster: '00a-landing-page.jpg',
        w: 870,
        h: 1942,
        width: 'cover',
        alt: 'The live Uniclass Black card landing page on a phone, scrolled from the top, with the card and the CPF field, through the card’s and the account’s benefits to the FAQ.',
        placement: 'after-hero',
      },
      {
        // Where the page leads: the approval screen, alone in its phone
        // ('00b-black-approval'), held on the card before it loops.
        src: '00b-black-approval.mp4',
        poster: '00b-black-approval.jpg',
        w: 870,
        h: 1958,
        width: 'cover',
        alt: 'The approval screen on a phone: “Congratulations. Your Uniclass Black card has been approved.”',
        placement: 'after-overview',
      },
      {
        // The parts of the page and the journey after it, in one piece: the
        // benefits carousel and the savings panel (stills), either side of the
        // decline that turns into the alternative card (playing, at 1.5x). No
        // backdrop: the two are composed on the page's colour
        // (scripts/compose-case-video.py, '01-benefits-and-savings-plain' and
        // '06-decline-plain'), then cut to their content and set in a row with
        // ffmpeg (setpts=PTS/1.5), 105px apart: carousel, phone, panel.
        src: '06-benefits-and-decline.mp4',
        poster: '06-benefits-and-decline.jpg',
        w: 1438,
        h: 940,
        width: 'plain',
        alt: 'The benefits carousel and the savings panel totalling cashback, the loyalty programme and the waived card fee into one monthly figure, beside the decline sequence moving from the refusal to the alternative card and its limit',
        // Its own line, so the two clips that close the page read as two
        // things: this page's parts, then the same system for another segment.
        caption: 'The benefits and the savings, and the decline that turns into another card.',
        placement: 'after-takeaway-01',
      },
      {
        src: '07-personnalite-studies.mp4',
        poster: '07-personnalite-studies.jpg',
        // Rests on the finished pair for 3s before playing again.
        hold: 3,
        w: 1892,
        h: 1840,
        width: 'plain',
        alt: 'Studies for the Itaú Personnalité landing page',
        // The one caption that does work the image cannot: it says these are
        // another segment on the same standard, not more of the Uniclass page.
        caption: 'The same system, for Itaú Personnalité.',
        placement: 'closing',
      },
    ],

    whatWeDid: [
      'The redesign of the bank’s customer-acquisition landing pages, first proven on Uniclass',
      'A reusable system and chassis, carried from design through development',
      'Journey audit and analysis of real sessions in FullStory',
    ],

    // No outcomes block. The lift figures this case used to show were removed
    // by request; the renderer drops the whole section when there are none,
    // rather than printing a label over empty space.

    overview: [
      'Itaú sells accounts and cards to very different people, and each of its landing pages used to be built on its own. I redesigned them and set the new standard the whole bank now uses for customer acquisition, in every segment and for every audience.',
      'The standard is a reusable system and chassis that shortened every stage, from design to development. Other designers at the bank now build their pages on it.',
      'Uniclass was the first page on it: account opening led by the credit card people came for. The recordings on this page come from it.',
    ],

    // One chapter: the parts, the chassis and the break were three short
    // sections of a paragraph each, which read as too many separate blocks.
    takeaways: [
      {
        index: '01',
        title: 'One system, from design to development',
        sections: [
          {
            body: [
              'Every new landing page started from a blank file. I took apart what they all share: an opening with the product and where to sign up, the benefits, what comes with the account, the questions people ask. I designed each part once, to work for any segment and any audience. A new page is now a matter of choosing the parts and writing them.',
              'The chassis carries the same structure from the design file into the code. Designers assemble pages from it, developers build on parts that already exist, and the handoff carries the page as it was designed. It covers the journey after the page too: on Uniclass, a decline turns into an approved alternative card.',
              'The new pages broke with the old ones twice. In look: led by the product, with the benefits up front. In build: assembled from one shared chassis.',
            ],
          },
        ],
      },
    ],

    notes: [
      {
        title: 'What it became',
        body: 'The standard for all of the bank’s customer-acquisition landing pages, in every segment and for every audience, used by the other designers at the company.',
      },
      {
        title: 'Adjacent work',
        body: 'Studies for Itaú Personnalité on the same system.',
      },
    ],

    getInTouch: {
      text: 'Want the longer version? That is a better conversation than a page.',
      button: 'Ask me about it',
      href: 'mailto:gabrielganza@gmail.com',
    },
  },

  // ── REAL CASE ────────────────────────────────────────────────────────────
  // Transcribed from case02selecaodepremios.md. Two notes carried over from the
  // brief's own annotations:
  //
  //   [[ sigilo ]]     If outcomes are added back, note that the absolute
  //                    figures in the brief (customer counts, mission and spin
  //                    totals, the cross-campaign comparison) expose base size
  //                    and were meant for the NDA version only.

  // ── STUDY PROJECT ────────────────────────────────────────────────────────
  // Self-initiated, not client work: no `client` field, so the hero does not
  // read as work done for Mercado Livre. Written from the project script and
  // the Figma file (DP19LUhWp6dPzvG93SGaBx, page "0 · Protótipo navegável").
  // Figures are composed from 3x Figma exports by scripts kept outside the
  // repo, in estudos-claudecode/meli-case-assets (compose.py, compare.py).
  // The "before" is a 402px print of the current app, upscaled.
  {
    slug: 'mercado-play-recommendations',
    description:
      'A study project on Mercado Play: giving recommendations from friends and family a place in the app, from the suggestion to the reply.',
    index: '03',
    title: 'Mercado Play recommendations',
    headline: 'No recommendation from someone you trust gets lost',
    tag: 'Study project',
    year: '2026',
    discipline: 'Product design',
    role: 'Product designer',

    // Before/after slider. After the first phones and the overview beside
    // them, so text comes between it and the cover; straight under the cover
    // the two made two screens with nothing to read.
    compare: {
      placement: 'after-overview',
      before: '00a-home-before.jpg',
      after: '00b-home-after.jpg',
      labelBefore: 'Before',
      labelAfter: 'After',
      alt: 'The Mercado Play home screen',
      caption:
        'Before and after: no price split, a smaller banner, and the first personal row visible without scrolling.',
    },

    images: [
      {
        src: '01-home.jpg',
        alt: 'Mercado Play home in the dark theme, with a row of titles recommended by people you know, each poster marked with the friend’s avatar',
        placement: 'after-cover',
        width: 'full',
      },
      {
        src: '02-recommend.jpg',
        // Each phone cut out on its own (scripts/extract-phones.py).
        size: [866, 1829],
        phones: [
          { src: '02-recommend-1.webp', alt: 'A title page with Save and Recommend under the play button' },
          { src: '02-recommend-2.webp', alt: 'The recommend sheet with recent contacts, an optional note and two ways to send' },
        ],
        alt: 'A title page with Save and Recommend under the play button, and the recommend sheet with recent contacts, an optional note and two ways to send',
        caption: 'Recommend sits next to Save: pick people, add a note, send in the app or on WhatsApp.',
        placement: 'after-overview',
        width: 'full',
      },
      {
        src: '05-saved-with-origin.jpg',
        // Each phone cut out on its own (scripts/extract-phones.py).
        size: [866, 1829],
        phones: [
          { src: '05-saved-with-origin-1.webp', alt: 'A recommended title opening with Andrés’s note' },
          { src: '05-saved-with-origin-2.webp', alt: 'My Play filtered to recommended titles, each labelled with who sent it and when' },
        ],
        alt: 'A recommended title opening with Andrés’s note, and My Play filtered to recommended titles, each labelled with who sent it and when',
        caption: 'The title arrives with who sent it and what they said.',
        placement: 'after-takeaway-01',
        width: 'full',
      },
      {
        src: '03-print-search.jpg',
        // Each phone cut out on its own (scripts/extract-phones.py).
        size: [866, 1829],
        phones: [
          { src: '03-print-search-2.webp', alt: 'Search offering the film it found in a screenshot of a chat, with Watch and Save' },
        ],
        alt: 'Search reading a screenshot of a chat on the device, then offering the film it found with Watch and Save',
        caption: 'A screenshot of a chat becomes a saved title, read on the device and discarded.',
        placement: 'after-takeaway-02',
        width: 'full',
      },
      {
        src: '04-feedback.jpg',
        // Each phone cut out on its own (scripts/extract-phones.py).
        size: [866, 1829],
        phones: [
          { src: '04-feedback-1.webp', alt: 'The Friends tab with a banner saying Andrés watched the recommended film' },
          { src: '04-feedback-2.webp', alt: 'The Friends tab: recommendations sent, who watched, and a one-tap reply' },
        ],
        alt: 'The Friends tab with a banner saying Andrés watched the recommended film, his reaction and a reply',
        caption: 'The Friends tab: what you sent, who watched, a one-tap reply.',
        placement: 'after-takeaway-03',
        width: 'full',
      },
    ],

    whatWeDid: [
      'Problem framing, benchmark and critique of the current app',
      'Information architecture and high-fidelity design in Figma',
      'Navigable prototype and validation plan',
    ],

    overview: [
      'A study project on Mercado Play, Mercado Livre’s free, ad-supported streaming service. It asks how the app could use the recommendations people already trade with friends and family.',
      'Today the home screen splits the catalogue by price and nothing on it is personal. Sharing a title sends a loose link and nothing comes back. People recommend films all the time, on WhatsApp and at dinner, and the recommendation gets lost on the way.',
    ],

    takeaways: [
      {
        index: '01',
        title: 'Giving the recommendation somewhere to land',
        sections: [
          {
            body: [
              'Streaming apps treat sharing as an exit: a loose link and nothing for the person who gets it. Here Recommend sits next to Save. You pick people, add a line if you want, and send it in the app or over WhatsApp. The title arrives with who sent it and what they said, and stays labelled in My Play.',
            ],
          },
        ],
      },
      {
        index: '02',
        title: 'A title nobody remembers',
        sections: [
          {
            body: [
              'Andrés’s father recommends films by describing them: “that Nolan one about the bomb.” Andrés ends up on Google. So search accepts a screenshot of the conversation, reads it on the device, finds the title and offers Watch and Save. The image is discarded and only the title is kept.',
            ],
          },
        ],
      },
      {
        index: '03',
        title: 'A reason for the sender to come back',
        sections: [
          {
            body: [
              'Why send a recommendation through the app at all? Because the app can tell you when the other person has watched it. The Friends tab shows “Andrés watched Interstellar”, with his reaction and a one-tap reply.',
              'That is the riskiest assumption, so I would test it first: a fake door that swaps Share for Recommend, then an A/B test on sessions per user.',
            ],
          },
        ],
      },
    ],

    notes: [
      {
        title: 'What I cut',
        body: 'Watching together live: Disney+ and Prime Video both dropped theirs for low use, so it became a dated invitation in phase two. Live friend activity was dropped, because what someone watches is more private than what they listen to.',
      },
      {
        title: 'How I worked',
        body: 'AI sped up research, production and critique. The framing, scope and design decisions were mine, and every figure was checked at the source.',
      },
    ],

    // Figma prototype, page "0 · Protótipo navegável", starting on the home.
    // Visitors only see it if the Figma file is shared by link.
    prototype: {
      embed:
        'https://embed.figma.com/proto/DP19LUhWp6dPzvG93SGaBx/Mercado-Play?page-id=278%3A1072&node-id=278-1074&starting-point-node-id=278%3A1074&scaling=contain&content-scaling=fixed&hide-ui=1&embed-host=portfolio',
      href: 'https://www.figma.com/proto/DP19LUhWp6dPzvG93SGaBx/Mercado-Play?page-id=278%3A1072&node-id=278-1074&starting-point-node-id=278%3A1074&scaling=contain&content-scaling=fixed&hide-ui=1',
      title: 'Navigable prototype of the Mercado Play recommendations flow',
      caption:
        'Recommend a film, open a recommended title, find one from a screenshot, and see who watched in Friends.',
      open: 'Open full screen',
    },

    getInTouch: {
      text: 'Happy to walk you through the decisions behind these screens.',
      button: 'Ask me about it',
      href: 'mailto:gabrielganza@gmail.com',
    },
  },
];

export const bySlug = (slug) => CASES.find((c) => c.slug === slug);

/** The cases on the site: everything not marked hidden. */
export const PUBLISHED_CASES = CASES.filter((c) => !c.hidden);
