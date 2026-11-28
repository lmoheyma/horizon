import { NavLink } from 'react-router'
import { sections } from './BarreHaute'

// NavLink pose aria-current="page" sur l'onglet actif.
// Largeur proportionnelle au libellé (flex-auto), police réduite sous 360 px : les cinq onglets tiennent sur une ligne dès 320 px.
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
            `flex h-16 min-w-0 flex-auto items-center justify-center px-0.5 text-center text-[11px] leading-tight tracking-[-0.01em] transition-colors min-[360px]:px-1 min-[360px]:text-[12px] min-[360px]:tracking-normal hover:text-bone focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ember ${isActive ? 'font-medium text-bone' : 'text-mist'}`
          }
        >
          {o.nom}
        </NavLink>
      ))}
    </nav>
  )
}
