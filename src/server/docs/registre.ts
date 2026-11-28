// Registre du contenu Docs : projet -> index et pages. Servi seulement derriere la session.
import { PROJETS_DOCS, sansPrefixeIntra, type DocsPage, type DocsProjet, type ProjetDocs, type ProjetListe } from '../../partage/docs.js'
import { indexBorn2beroot, pagesBorn2beroot } from './born2beroot/index.js'
import { indexCpp, pagesCpp } from './cpp/index.js'
import { indexCub3d, pagesCub3d } from './cub3d/index.js'
import { indexFdf, pagesFdf } from './fdf/index.js'
import { indexFractOl, pagesFractOl } from './fract-ol/index.js'
import { indexFtIrc, pagesFtIrc } from './ft_irc/index.js'
import { indexFtPrintf, pagesFtPrintf } from './ft_printf/index.js'
import { indexGetNextLine, pagesGetNextLine } from './get_next_line/index.js'
import { indexInception, pagesInception } from './inception/index.js'
import { indexLibft, pagesLibft } from './libft/index.js'
import { indexMiniRT, pagesMiniRT } from './minirt/index.js'
import { indexMinishell, pagesMinishell } from './minishell/index.js'
import { indexMinitalk, pagesMinitalk } from './minitalk/index.js'
import { indexNetPractice, pagesNetPractice } from './netpractice/index.js'
import { indexPhilosophers, pagesPhilosophers } from './philosophers/index.js'
import { indexPipex, pagesPipex } from './pipex/index.js'
import { indexPushSwap, pagesPushSwap } from './push_swap/index.js'
import { indexSoLong, pagesSoLong } from './so_long/index.js'
import { indexWebserv, pagesWebserv } from './webserv/index.js'

// Un projet de PROJETS_DOCS sans entree ici ne compile pas.
const projets: Record<ProjetDocs, { index: DocsProjet; pages: Record<string, DocsPage> }> = {
  libft: { index: indexLibft, pages: pagesLibft },
  ft_printf: { index: indexFtPrintf, pages: pagesFtPrintf },
  get_next_line: { index: indexGetNextLine, pages: pagesGetNextLine },
  born2beroot: { index: indexBorn2beroot, pages: pagesBorn2beroot },
  push_swap: { index: indexPushSwap, pages: pagesPushSwap },
  pipex: { index: indexPipex, pages: pagesPipex },
  minitalk: { index: indexMinitalk, pages: pagesMinitalk },
  so_long: { index: indexSoLong, pages: pagesSoLong },
  fdf: { index: indexFdf, pages: pagesFdf },
  'fract-ol': { index: indexFractOl, pages: pagesFractOl },
  philosophers: { index: indexPhilosophers, pages: pagesPhilosophers },
  minishell: { index: indexMinishell, pages: pagesMinishell },
  netpractice: { index: indexNetPractice, pages: pagesNetPractice },
  minirt: { index: indexMiniRT, pages: pagesMiniRT },
  cub3d: { index: indexCub3d, pages: pagesCub3d },
  cpp: { index: indexCpp, pages: pagesCpp },
  inception: { index: indexInception, pages: pagesInception },
  webserv: { index: indexWebserv, pages: pagesWebserv },
  ft_irc: { index: indexFtIrc, pages: pagesFtIrc },
}

const estProjetDocs = (projet: string): projet is ProjetDocs => Object.hasOwn(projets, projet)

export const projetDocs = (projet: string): DocsProjet | null => (estProjetDocs(projet) ? projets[projet].index : null)

export function pageDocs(projet: string, slug: string): DocsPage | null {
  if (!estProjetDocs(projet)) return null
  const pages = projets[projet].pages
  return Object.hasOwn(pages, slug) ? pages[slug]! : null
}

// Les slugs de l'intra sont prefixes (« 42cursus-minishell »), le registre non.
export const docsDuSlugIntra = (slug: string): DocsProjet | null => projetDocs(sansPrefixeIntra(slug))

// Dans l'ordre de PROJETS_DOCS, celui du cursus.
export const listeDocs = (): ProjetListe[] =>
  PROJETS_DOCS.map((p) => projets[p].index).map((index) => ({ projet: index.projet, titre: index.titre, concepts: index.concepts }))
