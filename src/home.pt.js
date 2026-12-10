/**
 * The home page in Portuguese, keyed by the `data-i18n` attribute each element
 * carries in index.html.
 *
 * Kept out of the HTML so index.html stays readable — three of these are full
 * paragraphs, and they would be unreadable crammed into an attribute.
 *
 * The case titles here repeat what cases.pt.js says, because index.html is
 * hand-written and does not go through the generator. If a case is renamed it
 * has to be renamed in both places; the English list has the same problem
 * today, so this does not add one.
 */

export const HOME_PT = {
  title: 'Gabriel Ganzarolli — Product Designer',
  description:
    'Gabriel Ganzarolli — Product Designer em São Paulo, no maior banco da América Latina. Interesse particular em design engineering e filosofia.',

  bio: 'Product Designer em São Paulo, hoje no maior banco da América Latina. Interesse particular em design engineering e filosofia.',

  selectedWork: 'Trabalhos selecionados',

  c1: 'Aquisição Uniclass pelo cartão',
  c2: 'Seleção de Prêmios',
  c3: 'Hub do Aposentado',
  c5: 'Console do Minhas Vantagens',
  c6: 'Indicações no Mercado Play',

  aboutMe: 'Sobre mim',

  lede: 'Product designer sênior no Itaú Unibanco, em São Paulo. Cinco anos lá, em produtos digitais e físicos.',

  about1:
    'Trabalho com abertura de conta, pedido de cartão de crédito, mecânicas de gamification de um programa de relacionamento e pesquisa sobre as barreiras de acessibilidade que aposentados do INSS encontram em produtos financeiros. O compliance entra desde o começo.',

  about2:
    'Antes do banco, fui da Klabin, em embalagens inteligentes e sustentáveis com sensores e microcontroladores. Antes disso, pesquisei ergonomia na Unesp, onde me formei em Design de Produto e assinei um estudo sobre autoimagem em pessoas com prótese de membro inferior. Meu interesse por acessibilidade começou ali.',

  about3:
    'Também estudo Filosofia na USP, e gosto de trabalhar onde decisões de interface viram comportamento.',

  factNow: 'Hoje',
  factNowV: 'Product designer sênior, Itaú Unibanco',
  factBefore: 'Antes',
  factBeforeV: 'Klabin · Laboratório de Ergonomia e Interfaces da Unesp',
  factEdu: 'Formação',
  factEduV: 'Design de Produto, Unesp · Filosofia, USP (em andamento)',
  factLang: 'Idiomas',
  factLangV: 'Português, inglês',

  getInTouch: 'Fale comigo',
};

/**
 * What the particle field spells, per language.
 *
 * The name and the job title are the same in both — "product designer" is what
 * the job is called here too. Only the two navigational words change.
 *
 * These are rasterised to a canvas and sampled, so they are set in capitals and
 * kept short; a long phrase shrinks to fit and the letterforms stop reading as
 * letters.
 */
// The opening phrase: the name, then what and where, as three rows at one
// size. (Smaller rows under a larger name did not read: the fur's hair length
// is set per phrase, so at under half the size the small letters blurred.)
const OPENING = {
  en: 'GABRIEL GANZAROLLI\nPRODUCT DESIGNER\nBASED IN SÃO PAULO',
  pt: 'GABRIEL GANZAROLLI\nPRODUCT DESIGNER\nEM SÃO PAULO',
};

export const PHRASES = {
  en: [OPENING.en, 'PRODUCT DESIGNER', 'WORK', 'ABOUT ME'],
  pt: [OPENING.pt, 'PRODUCT DESIGNER', 'TRABALHOS', 'SOBRE MIM'],
};
