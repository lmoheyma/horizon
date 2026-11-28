import { NavLink } from 'react-router'
import { useOuvrirPalette } from '../usePalette'
import { useSession } from '../useSession'
import { Avatar } from './Avatar'
import { Marque } from './Marque'

export const sections = [
  { chemin: '/', nom: 'Accueil' },
  { chemin: '/comprendre', nom: 'Comprendre' },
  { chemin: '/projets', nom: 'Objectif RNCP' },
  { chemin: '/progression', nom: 'Progression' },
  { chemin: '/cluster', nom: 'Cluster' },
]

// 42ranking, le classement : site frere, ouvert dans un nouvel onglet.
export const CLASSEMENT = 'https://42ranking.fr/'

export function BarreHaute() {
  const { me } = useSession()
  const ouvrirPalette = useOuvrirPalette()
  const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember'
  return (
    <header className="flex h-16 items-center gap-4 border-b border-white/[0.06] bg-ink px-6 md:gap-8 lg:px-14">
      <div className="shrink-0">
        <Marque />
      </div>
      <nav aria-label="Navigation principale" className="hidden h-full items-center gap-7 overflow-x-auto text-[13px] md:flex">
        {sections.map((s) => (
          <NavLink
            key={s.chemin}
            to={s.chemin}
            end={s.chemin === '/'}
            className={({ isActive }) =>
              `rounded-[4px] py-1 whitespace-nowrap transition-colors ${focus} ${isActive ? 'font-medium text-bone' : 'text-mist hover:text-bone'}`
            }
          >
            {s.nom}
          </NavLink>
        ))}
        <span aria-hidden="true" className="h-3.5 w-px shrink-0 bg-white/[0.1]" />
        <a href={CLASSEMENT} target="_blank" rel="noopener" className={`rounded-[4px] py-1 whitespace-nowrap text-mist transition-colors hover:text-bone ${focus}`}>
          Classement&nbsp;↗<span className="sr-only"> (nouvel onglet)</span>
        </a>
      </nav>
      <button
        type="button"
        onClick={ouvrirPalette}
        aria-label="Chercher un projet"
        className={`ml-auto flex h-8 cursor-pointer items-center justify-between gap-4 rounded-[6px] border border-white/[0.07] bg-night px-2.5 text-[12px] text-mist transition-colors hover:border-white/[0.14] hover:text-bone lg:w-60 ${focus}`}
      >
        <svg viewBox="0 0 16 16" className="size-3.5 lg:hidden" aria-hidden="true">
          <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10.5 10.5 L14 14" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        <span className="hidden text-mist lg:inline">Rechercher…</span>
        <kbd className="hidden font-mono text-[11px] text-mist lg:inline">⌘&nbsp;K</kbd>
      </button>
      <form method="post" action="/logout" className="shrink-0">
        <button type="submit" className={`cursor-pointer rounded-[4px] text-[12px] whitespace-nowrap text-mist transition-colors hover:text-bone ${focus}`}>
          Déconnexion
        </button>
      </form>
      <Avatar url={me.imageUrl} login={me.login} />
    </header>
  )
}
