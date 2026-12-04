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
 *   year, discipline, role, duration — the meta row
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
      'A World Cup prize mechanic inside Itaú\'s relationship programme: weekly spins and missions built to reward customers, never to feel like a bet.',
    index: '01',
    title: 'Seleção de Prêmios',
    headline: 'A prize mechanic that had to feel like a bank, not a bet',
    tag: 'Gamification',
    client: 'Itaú Unibanco',
    year: '2026',
    discipline: 'Product design',
    role: 'Senior product designer',
    duration: '12-week campaign',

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
        alt: 'Campaign home with the available spin, the countdown to the final draw, and the programme explainer',
        caption: 'Campaign home: your spin, the countdown to the final draw, the programme.',
        placement: 'after-overview',
        width: 'full',
      },
      {
        src: '03-spin-and-draws.png',
        alt: 'The prize spin, and the screen tracking which draws a customer is entered into',
        caption: 'The spin, and the lucky numbers already earned.',
        placement: 'after-takeaway-01',
        width: 'full',
      },
      {
        src: '05-progression.png',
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
          'Support cases across the whole campaign, low friction for the volume',
      },
    ],

    overview: [
      'For the 2026 World Cup, Itaú ran a campaign inside Minhas Vantagens with Ronaldo as its face. Weekly missions earned lucky numbers and spins, which entered customers into instant prizes and draws, up to a million reais in gold bars.',
      'A spinning wheel with a gold jackpot looks like gambling. This had to look like a bank rewarding its own customers, so nothing was ever staked, every client got a lucky number just for being a client, and the look stayed close to the bank’s own voice.',
    ],

    whatMadeItWork: [
      'Reused the LE3 solution built for partner campaigns',
      'Near-real-time mission data over Kafka',
      'A resilience programme ahead of launch',
    ],

    takeaways: [
      {
        index: '01',
        title: 'Rewarding, never wagering',
        sections: [
          {
            body: [
              'Nobody could lose anything. Chances were earned by doing things, never bought. That did more for trust than any visual reassurance, and every screen was easier to write because there was no loss to explain.',
            ],
          },
        ],
      },
      {
        index: '02',
        title: 'Borrowed from games, not from casinos',
        sections: [
          {
            body: [
              'A weekly rhythm, an instant reward and a slower progression underneath is what brings people back to a game. A higher programme level meant more lucky numbers, so long-time customers saw their relationship in their odds.',
              'Launching to the whole base meant a spike, and the platform held. Enrolment ran about ten times the previous internal benchmark.',
            ],
          },
        ],
      },
    ],
  },


  // ── REAL CASE ────────────────────────────────────────────────────────────
  //   [[ confirmar ]]  `role`. `year` is 2024, which the date picker in the
  //                    product confirms (screen shows 10/02/2024).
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
    index: '04',
    title: 'Minhas Vantagens console',
    headline: 'The manager who had to ask the client',
    description:
      'An internal console giving Itaú branch managers the same view of the relationship programme their clients see, plus the reasons a level was lost.',
    tag: 'Product design',
    client: 'Itaú Unibanco',
    year: '2024',
    discipline: 'Product design',
    role: 'Senior product designer',

    // A looping walkthrough in a laptop, composed by
    // scripts/compose-console-laptop.py from the original recording.
    videos: [
      {
        src: 'console-laptop.mp4',
        poster: 'console-laptop.jpg',
        w: 1700,
        h: 1176,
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
    ],

    takeaways: [
      {
        index: '01',
        title: 'The question was pointed the wrong way',
        sections: [
          {
            body: [
              'A client asks what happened to their level, and the manager can only go by what the client remembers. The console gives the manager the same picture the client sees, plus the reasons.',
            ],
          },
        ],
      },
      {
        index: '02',
        title: 'Loss is the part people ask about',
        sections: [
          {
            body: [
              'It leads with risk: steps lost, and a warning when a client is close to a downgrade. The history filters to lost steps, rule changes and segment changes, the events clients come in angry about.',
            ],
          },
        ],
      },
      {
        index: '03',
        title: 'An abstract programme priced in steps',
        sections: [
          {
            body: [
              'Each product shows what it is worth, and accumulation products show a figure against a threshold. The programme becomes a concrete conversation at the desk.',
            ],
          },
        ],
      },
    ],

    // Stated plainly and no further: the award's name is known, its categories
    // and criteria are not, and a portfolio is the wrong place to pad a
    // credential with detail nobody checked.
    notes: [
      {
        title: 'Recognition',
        body: 'The Minhas Vantagens platform won first place for impact and design at Itaú’s Itubers Transformam awards.',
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
      'A space inside the Itaú app where retirees link and manage INSS benefits, pensions and allowances in one place instead of across separate channels.',
    index: '05',
    title: 'Retiree Hub',
    headline: 'A unified space for financial benefits',
    tag: 'Banking',
    client: 'Itaú Unibanco',
    year: '2025',
    discipline: 'Product design',
    role: 'Product designer',

    images: [
      {
        src: '01-hero.png',
        alt: 'The INSS benefits hub inside the Itaú app',
        placement: 'after-cover',
        width: 'full',
      },
      {
        src: '06-why-bother.png',
        alt: 'The benefits of linking a benefit to the Itaú account',
        caption: 'Why link a benefit.',
        placement: 'after-overview',
        width: 'full',
      },
      {
        src: '03-multi-select.png',
        alt: 'Multi-select benefit picker and a benefit’s detail screen',
        caption:
          'Picking several benefits, and one benefit’s detail.',
        placement: 'after-takeaway-02',
        width: 'full',
      },
      {
        src: '07-status-timeline.png',
        alt: 'The request status timeline',
        caption: 'The status timeline.',
        placement: 'after-takeaway-03',
        width: 'full',
      },
    ],

    videos: [
      {
        src: 'step-by-step-scroll.mp4',
        poster: 'step-by-step-scroll.jpg',
        w: 1700,
        h: 1176,
        alt: 'The step-by-step page scrolling from the title to the button that opens the Meu INSS app, through the three steps for finding the benefit number',
        caption: 'The step-by-step for finding the number, from the first step to the button.',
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
      'A space in the Itaú app where retirees link and manage their benefits in one place. They often juggle INSS retirement, pensions and allowances across different channels, each with its own dates. Not knowing what arrives and when is a constant worry.',
      'We put it all in one clear view, with an easy way to add, check and update each benefit.',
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
  // Uses the standard template, like the other real cases. The brief asked for
  // "the long layout of Retiree Hub", but that layout was retired when Retiree
  // Hub was moved onto this one — see the note there.
  //
  //   [[ confirmar ]]  `year` — screens show Feb 2024 but the project ran over
  //                    a year. `role` — confirm the title you want to use.
  //
  //   [[ confirmar ]]  Time saved is stated as 30% because the source was
  //                    "quase 40, trinta e poucos" — thirty-something is
  //                    certain, 35 was not. Raise it once confirmed.
  //
  //   [[ revisar ]]    04-refinancing is deliberately not included: the brief
  //                    flags that screen as showing four fields with the same
  //                    label and value, so probably a component-variant sheet
  //                    rather than the final screen. The file is not imported.
  {
    // Slug stays atm-accessibility: it is the published URL, and both the
    // canonical and og:url are built from it.
    slug: 'atm-accessibility',
    // Social/search description. 120-160 chars, drawn from this page's own
    // content rather than boilerplate.
    description:
      'A full redesign of Itaú\'s ATM network and the design system built for it, for customers who cannot read a screen, see it, or aim precisely.',
    index: '06',
    title: 'ATM redesign',
    headline: 'Rebuilding the ATM and its design system around accessibility',
    tag: 'Design system',
    client: 'Itaú Unibanco',
    year: '2024',
    discipline: 'Product design, design systems',
    role: 'Senior product designer',
    duration: 'Over a year',

    // Before/after slider, shown in the hero position.
    compare: {
      before: '01a-home-before.png',
      after: '01b-home-after.png',
      labelBefore: 'Before',
      labelAfter: 'After',
      alt: 'The ATM home screen before and after the redesign',
      caption:
        'Twelve competing options became eight, each with an icon and a target sized for an unsteady hand.',
    },

    // Shown together as one block rather than as three separate bands: they
    // are one artefact — the system — not three moments in a journey. No
    // caption or label by request; the alt text carries the description for
    // anyone who cannot see them.
    group: {
      lead: '08-components.png',
      leadAlt: 'Button components across primary, secondary and disabled states, in two sizes',
      rest: [
        {
          src: '05-spec-input-field.png',
          alt: 'Specification of how the input field grows with its content',
        },
      ],
    },

    images: [
      {
        src: '02-payment-input.png',
        alt: 'The payment amount screen, with an on-screen keypad and the invoice amount shown for reference',
        caption: 'The amount being paid sits under the field, so checking it is free.',
        placement: 'after-takeaway-01',
        width: 'full',
      },
      {
        src: '07-limit-split.png',
        alt: 'Splitting a credit limit between two cards',
        caption: 'One screen, one decision, both sides of the transfer visible.',
        placement: 'after-takeaway-02',
        width: 'full',
      },
      {
        src: '06-spec-spacing.png',
        alt: 'Spacing annotated on the payment confirmation screen using the design system tokens',
        caption:
          'Spacing in shared tokens, so terminal and app measure the same way.',
        placement: 'after-takeaway-03',
        width: 'full',
      },
      {
        src: '03-date-picker.png',
        alt: 'Choosing a due date in the renegotiation flow',
        caption:
          'Unavailable dates stay visible in grey; the chosen date is repeated in words.',
        placement: 'after-overview',
        width: 'full',
      },
    ],

    whatWeDid: [
      'Field research and lab sessions with older and disabled customers',
      'Redesign of the terminal’s screens, with a design system built for it',
      'Accessibility specification, voice journeys and handoff',
    ],

    outcomes: [
      { prefix: '+', value: '50', unit: '%', caption: 'Increase in NPS for the ATM experience' },
      { prefix: '−', value: '30', unit: '%', caption: 'Median time to complete a transaction' },
      {
        value: '2',
        unit: '×',
        caption: 'Every journey designed twice, once on screen and once in voice',
      },
    ],

    overview: [
      'A redesign of Itaú’s ATMs, with a new design system built for them. People use an ATM standing up, often outdoors and in a hurry: customers with low vision or limited mobility, people who can’t read, older customers with a queue behind them.',
      'The old terminal was a wall of equal options with the important detail in the smallest type, and it couldn’t run a screen reader. Research showed that people don’t read at an ATM. They go by shape, colour, position and touch. So we cut options per screen, enlarged targets and contrast, added icons beside words and kept the same three exits in the same place. The bank also built its own audio layer, and every journey was designed twice: on screen and in voice.',
    ],

    takeaways: [
      {
        index: '01',
        title: 'People do not read at an ATM',
        sections: [
          {
            body: [
              'Field visits and lab sessions with older, blind, motor-impaired and non-reading customers all pointed the same way: nobody reads a screen with a queue behind them. They scan for shape, colour and position, and confirm with their hands.',
              'So the small text that carried the important detail was removed, the numbers that matter were made large, and every constraint is written out instead of implied by a disabled button.',
            ],
          },
        ],
      },
      {
        index: '02',
        title: 'Complexity does not need more steps',
        sections: [
          {
            body: [
              'Splitting a credit limit between cards is the hardest thing a customer can do at the machine. It fits on one screen: source on the left, destination on the right, limits side by side, and a confirm button that stays inactive until there is something to confirm.',
            ],
          },
        ],
      },
      {
        index: '03',
        title: 'A system built to be built',
        sections: [
          {
            body: [
              'The system reuses the bank’s app tokens, so the terminal isn’t an island. What changed came from the context: larger type and targets for a screen at arm’s length, higher contrast for glare, fewer options, and the same three anchors at the bottom of every screen.',
              'Developers got the system plus an accessibility specification, which decides whether any of this survives the build.',
            ],
          },
        ],
      },
    ],

    whatMadeItWork: [
      'No screen reader could run on the machines, so the bank built its own audio layer',
      'Developers got two specifications per journey, screens and voice',
    ],
  },


  // ── REAL CASE ────────────────────────────────────────────────────────────
  // Transcribed from case-01-uniclass-card-first.md. Everything is a screen
  // recording, except the first figure of the chapters, which is a still.
  //
  //   [[ confirmar ]]  Which of the two walkthrough directions won the A/B
  //                    test. The caption says only that both were tested.
  {
    slug: 'uniclass-card-first-acquisition',
    // Shown in the clear: `confidential: true` would put every figure behind the
    // frosted pane again.
    confidential: false,
    description:
      'Raising account-opening conversion at Itaú Uniclass by leading with the credit card people came for, and keeping customers a premium decline would have lost.',
    index: '02',
    title: 'Uniclass card-first acquisition',
    // Still naming both products, but not as a swap performed on someone.
    // "The card they came for, the account they left with" described the same
    // journey as a bait — which is not what the work was, and not a thing to
    // put at the top of a page. This is the overview's own phrase.
    headline: 'One journey, two products',
    tag: 'Product design',
    client: 'Itaú Unibanco',
    year: '2026',
    discipline: 'Product design',
    role: 'Senior product designer',
    duration: '3 weeks',

    // One screen is a still, not a clip: the benefits and savings figure
    // (one frame of each recording, mouse cursors painted out; see
    // scripts/compose-case-video.py).
    images: [
      {
        src: '01-benefits-and-savings.jpg',
        alt: 'Two phones: the landing page opening with the card’s benefits, and the savings panel totalling cashback, the loyalty programme and the waived card fee into one monthly figure',
        // One argument, two screens: the page leading with what the card gives
        // you, and the panel that turns that into a number.
        placement: 'after-takeaway-01',
        width: 'full',
      },
    ],

    // Each clip is composed in the Mercado Play figures' style by
    // scripts/compose-case-video.py: the recordings play inside complete phones
    // on a background made of the screens themselves. Dimensions are the
    // encoded size, carried here so the renderer can reserve the box before the
    // file lands.
    videos: [
      {
        src: '06-decline-to-signature.mp4',
        poster: '06-decline-to-signature.jpg',
        w: 1700,
        h: 1176,
        alt: 'The decline sequence, moving from the refusal to the alternative card and its limit',
        placement: 'after-takeaway-02',
      },
      {
        src: '05-black-approval.mp4',
        poster: '05-black-approval.jpg',
        w: 1700,
        h: 1176,
        alt: 'The approval screen for the premium card, showing the approved limit',
        // On its own: the finished journey in the conservative style the last
        // chapter describes.
        placement: 'after-takeaway-03',
      },
      {
        // The page's opening asset: the whole journey, twice, before the
        // overview and before any of the chapters start pulling single screens
        // out of it.
        src: '03-walkthroughs.mp4',
        poster: '03-walkthroughs.jpg',
        w: 1700,
        h: 1176,
        alt: 'Two walkthroughs of the same landing page in two design directions, version A on the left and version B on the right',
        caption:
          'Version A on the left, B on the right. Both went to A/B test.',
        // Before the overview, not after it: the video is the first thing the
        // body of the page shows (and it is not repeated anywhere else).
        placement: 'before-overview',
      },
      {
        src: '07-personnalite-studies.mp4',
        poster: '07-personnalite-studies.jpg',
        w: 1700,
        h: 1176,
        alt: 'Studies for the Itaú Personnalité landing page',
        // The one caption that does work the image cannot: without it these
        // read as part of the Uniclass page rather than as the project the
        // Uniclass result won.
        caption:
          'A separate project, for Itaú Personnalité, briefed after the Uniclass page worked.',
        placement: 'closing',
      },
    ],

    whatWeDid: [
      'Journey audit and analysis of real sessions in FullStory',
      'A workshop on pain points and hypotheses',
      'Interaction and content design, including an alternative offer for declined profiles',
    ],

    // No outcomes block. The lift figures this case used to show were removed
    // by request; the renderer drops the whole section when there are none,
    // rather than printing a label over empty space.

    overview: [
      'The brief was to raise account-opening conversion for Uniclass, Itaú’s mid-income segment. We entered through the credit card, which is what people shop for, and the account came with it, with a fallback offer for anyone who didn’t clear the premium tier.',
      'Session recordings and funnel data showed three drop-offs: the landing page, the final offer screen and the in-app resumption screen. Each described the bank’s process instead of the customer’s reason for being there.',
    ],

    takeaways: [
      {
        index: '01',
        title: 'Selling the reason, not the process',
        sections: [
          {
            body: [
              'Real sessions showed people leaving before deciding it was worth starting. So the page adds the benefits up: one monthly figure that opens into the cashback, the loyalty programme and the waived fee. The promise becomes an amount they can check.',
            ],
          },
        ],
      },
      {
        index: '02',
        title: 'A decline that keeps the customer',
        sections: [
          {
            body: [
              'The alternative card appears only after credit analysis, so it reads as an approved offer, not a hedge. The sequence states the decline once, plainly, then spends the rest of the screen on what the customer can have.',
            ],
          },
        ],
      },
      {
        index: '03',
        title: 'Structure outperformed style',
        sections: [
          {
            body: [
              'I designed versions from a digital-bank look to the bank’s traditional voice. Directors chose the conservative one, and the results came anyway. The gain was in the order of the journey and the words on each screen, not the style.',
            ],
          },
        ],
      },
    ],

    notes: [
      {
        title: 'What it became',
        body: 'The chassis I built for this page became the standard for all of the bank’s account-opening and card-contracting landing pages.',
      },
      {
        title: 'Adjacent work',
        body: 'Studies for the Personnalité landing page. The Uniclass result won that brief.',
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
  //   [[ confirmar ]]  `duration` is the campaign length, not necessarily how
  //                    long you were on it. Confirm before publishing.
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

    // Before/after slider, shown in the hero position, as on the ATM case.
    compare: {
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
        alt: 'A title page with Save and Recommend under the play button, and the recommend sheet with recent contacts, an optional note and two ways to send',
        caption: 'Recommend sits next to Save: pick people, add a note, send in the app or on WhatsApp.',
        placement: 'after-overview',
        width: 'full',
      },
      {
        src: '05-saved-with-origin.jpg',
        alt: 'A recommended title opening with Andrés’s note, and My Play filtered to recommended titles, each labelled with who sent it and when',
        caption: 'The title arrives with who sent it and what they said.',
        placement: 'after-takeaway-01',
        width: 'full',
      },
      {
        src: '03-print-search.jpg',
        alt: 'Search reading a screenshot of a chat on the device, then offering the film it found with Watch and Save',
        caption: 'A screenshot of a chat becomes a saved title, read on the device and discarded.',
        placement: 'after-takeaway-02',
        width: 'full',
      },
      {
        src: '04-feedback.jpg',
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
      'A study project on Mercado Play, Mercado Livre’s free, ad-supported streaming service. The question: how could the app use the recommendations people already trade with friends and family?',
      'Today the home screen splits the catalogue by price and nothing on it is personal. Sharing a title sends a loose link and nothing comes back. People recommend films all the time, on WhatsApp and at dinner, and the recommendation gets lost on the way. The project fits in one line: no recommendation from someone you trust gets lost.',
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
              'The riskier question was why anyone would send a recommendation through the app instead of WhatsApp. The answer is what WhatsApp can’t give: knowing the other person watched it. The Friends tab shows “Andrés watched Interstellar”, with his reaction and a one-tap reply.',
              'That return is the riskiest assumption, so I would test it first: a fake door that swaps Share for Recommend, then an A/B test on sessions per user.',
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
