import { NavLink } from 'react-router'
import { sections } from './BarreHaute'

// NavLink pose aria-current="page" sur l'onglet actif.
// Les cinq onglets tiennent dans 320 px : un libellé long passe sur deux lignes plutôt que de défiler.
export function Onglets() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 flex min-h-16 border-t border-white/[0.06] bg-ink/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      aria-label="Navigation"
    >
      {sections.map((o) => (
        <NavLink
          key={o.nom}
          to={o.chemin}
          end={o.chemin === '/'}
          className={({ isActive }) =>
            `flex h-16 min-w-0 flex-1 items-center justify-center px-1 text-center text-[12px] leading-tight transition-colors hover:text-bone focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ember ${isActive ? 'font-medium text-bone' : 'text-mist'}`
          }
        >
          {o.nom}
        </NavLink>
      ))}
    </nav>
  )
}
