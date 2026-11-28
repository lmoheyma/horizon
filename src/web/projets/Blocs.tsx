import type { Projets } from '../../partage/ecrans'
import type { EtatBloc } from '../../partage/rncp/evaluer'
import { nomProjet } from './Chemin'
import { milliers } from '../format'


// Jauge en SVG (CSP : pas d'attribut style). Validé en bone, plan en ember, sur le total min.
export function Jauge({ valide, plan, min }: { valide: number; plan: number; min: number }) {
  const pct = (n: number) => `${Math.min(100, (n / min) * 100)}%`
  return (
    <svg className="h-[3px] w-full" aria-hidden="true">
      <rect width="100%" height="100%" rx="1.5" className="fill-white/[0.08]" />
      <rect width={pct(plan)} height="100%" rx="1.5" className="fill-ember" />
      <rect width={pct(valide)} height="100%" rx="1.5" className="fill-bone" />
    </svg>
  )
}

function phrase(b: EtatBloc): string {
  if (b.rempli) return 'Bloc complet.'
  const p = Math.max(0, b.projetsMin - b.projets.length)
  const xp = Math.max(0, b.xpMin - b.xp)
  const morceaux = [p > 0 && `${p} projet${p > 1 ? 's' : ''}`, xp > 0 && `${milliers.format(xp)}\u00A0XP`].filter(Boolean)
  return `Il manque ${morceaux.join(' et ')}.`
}

// `valides` : blocs sans plan (ce qui est acquis) ; `blocs` : avec plan.
export function Blocs({ valides, blocs, catalogue }: { valides: EtatBloc[]; blocs: EtatBloc[]; catalogue: Projets['rncp']['catalogue'] }) {
  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-[11px] font-medium tracking-[0.12em] text-mist uppercase">Les {blocs.length} blocs de l’option</h2>
        <p className="flex items-center gap-4 text-[12.5px] text-mist">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-bone" />
            validé
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-ember" />
            avec ton plan
          </span>
        </p>
      </div>
      <div className={`grid gap-3.5 md:grid-cols-2 ${blocs.length === 3 ? 'lg:grid-cols-3' : ''}`}>
        {blocs.map((b, i) => {
          const v = valides[i]!
          return (
            <div key={b.id} className="surface-v8 flex flex-col gap-3.5 rounded-[8px] border border-white/[0.06] bg-night p-5">
              <h3 className="flex items-center justify-between gap-2 font-display text-[17px] font-semibold tracking-[-0.02em] text-bone">
                <span>{b.nom}</span>
                {/* Même code que la légende : bone si le bloc est déjà rempli par les projets validés, ember s'il l'est grâce au plan. */}
                {b.rempli && <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${v.rempli ? 'bg-bone' : 'bg-ember'}`} />}
              </h3>
              <div className="flex flex-col gap-1.5">
                <Jauge valide={v.xp} plan={b.xp} min={b.xpMin} />
                <p className="font-mono text-[12px] text-mist tabular-nums">
                  <span aria-hidden="true">
                    {milliers.format(b.xp)} / {milliers.format(b.xpMin)}&nbsp;XP
                  </span>
                  <span className="sr-only">{`${milliers.format(v.xp)} validés, ${milliers.format(b.xp)} avec ton plan / ${milliers.format(b.xpMin)}\u00A0XP`}</span>
                </p>
              </div>
              <div className="flex flex-col gap-1.5">
                <Jauge valide={v.projets.length} plan={b.projets.length} min={b.projetsMin} />
                <p className="font-mono text-[12px] text-mist tabular-nums">
                  <span aria-hidden="true">
                    {b.projets.length} / {b.projetsMin} projet{b.projetsMin > 1 ? 's' : ''}
                  </span>
                  <span className="sr-only">{`${v.projets.length} validé${v.projets.length > 1 ? 's' : ''}, ${b.projets.length} avec ton plan / ${b.projetsMin} projet${b.projetsMin > 1 ? 's' : ''}`}</span>
                </p>
              </div>
              <p className={`border-t border-white/[0.06] pt-3 text-[13.5px] ${b.rempli ? 'text-bone' : 'text-bone/90'}`}>{phrase(b)}</p>
              {v.projets.length > 0 && <p className="text-[12.5px] text-mist">{v.projets.map((s) => nomProjet(s, catalogue)).join(', ')}</p>}
            </div>
          )
        })}
      </div>
    </section>
  )
}
