import { NavLink } from 'react-router'
import { sections } from './BarreHaute'

// NavLink pose aria-current="page" sur l'onglet actif.
export function Onglets() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 flex min-h-16 overflow-x-auto border-t border-white/[0.06] bg-ink/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md [scrollbar-width:none] md:hidden"
      aria-label="Navigation"
    >
      {sections.map((o) => (
        <NavLink
          key={o.nom}
          to={o.chemin}
          end={o.chemin === '/'}
          className={({ isActive }) =>
            `flex h-16 flex-1 shrink-0 items-center justify-center px-2.5 text-[12px] whitespace-nowrap transition-colors hover:text-bone focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ember ${isActive ? 'font-medium text-bone' : 'text-mist'}`
          }
        >
          {o.nom}
        </NavLink>
      ))}
    </nav>
  )
}
