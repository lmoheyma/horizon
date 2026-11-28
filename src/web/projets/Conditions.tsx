import type { Condition, IdCondition } from '../../partage/rncp/evaluer'

const noms: Record<IdCondition, string> = {
  tronc_commun: 'Tronc commun',
  level: 'Level',
  evenements: 'Événements pédagogiques',
  experiences: 'Expériences pro',
  suite: 'Projet Suite',
  groupe: 'Projets en groupe',
}

export function Coche({ classe = 'text-bone', label = 'remplie' }: { classe?: string; label?: string | null }) {
  return (
    <svg viewBox="0 0 16 16" className={`size-3.5 shrink-0 ${classe}`} fill="none" stroke="currentColor" strokeWidth="2" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <path d="M3 8.5l3.2 3L13 4.5" />
    </svg>
  )
}

export function Conditions({ conditions, classe = '', integre = false }: { conditions: Condition[]; classe?: string; integre?: boolean }) {
  const n = conditions.filter((c) => c.etat === 'remplie').length
  // Une ligne par condition : marque, nom, valeur à droite.
  const liste = (
    <ul className="flex flex-col divide-y divide-white/[0.06]">
      {conditions.map((c) => (
        <li key={c.id} className="flex items-center gap-3 py-2.5 text-[13.5px]">
          {c.etat === 'remplie' ? (
            <Coche classe="text-bone" />
          ) : (
            <span aria-hidden="true" className={`size-3.5 shrink-0 rounded-full border ${c.etat === 'manque' ? 'border-white/20' : 'border-ember'}`} />
          )}
          <span className={`flex-1 ${c.etat === 'manque' ? 'text-mist' : 'text-bone'}`}>{noms[c.id]}</span>
          {c.etat === 'a_verifier' ? (
            <>
              <span className="sr-only">(à vérifier)</span>
              <span className="text-right text-[12.5px] text-ember">à vérifier sur gcc.42.fr</span>
            </>
          ) : (
            <>
              {c.etat === 'manque' && <span className="sr-only">(non remplie)</span>}
              {c.valeur !== '' && (
                <span className="font-mono text-[12px] text-mist tabular-nums">
                  {c.id === 'level' ? c.valeur.replace(/^[\d.]+/, (x) => Number(x).toFixed(2)) : c.valeur}
                </span>
              )}
            </>
          )}
        </li>
      ))}
    </ul>
  )

  if (integre) {
    return (
      <section className={`flex flex-col gap-2 border-t border-white/[0.06] pt-4 ${classe}`}>
        <h2 className="flex items-baseline justify-between gap-3 text-[11px] font-medium tracking-[0.12em] text-mist uppercase">
          <span>Conditions communes</span>
          <span className="font-mono text-[11px] font-normal tracking-normal normal-case tabular-nums">
            {n} sur {conditions.length} remplies
          </span>
        </h2>
        {liste}
      </section>
    )
  }

  // Téléphone : une ligne repliée ; à partir de md, la liste reste visible.
  return (
    <section className={`flex flex-col gap-3 ${classe}`}>
      <details className="group md:hidden">
        <summary className="surface-v8 flex cursor-pointer items-center justify-between gap-3 rounded-[8px] border border-white/[0.07] bg-night px-4 py-3 text-[13.5px] text-bone transition-colors hover:border-white/[0.14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember">
          <span className="tabular-nums">
            Conditions communes {n} / {conditions.length}
          </span>
          <svg viewBox="0 0 16 16" className="size-4 shrink-0 text-mist motion-safe:transition-transform group-open:rotate-90" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M6 3.5l4.5 4.5L6 12.5" />
          </svg>
        </summary>
        <div className="mt-2 rounded-[8px] border border-white/[0.06] bg-night px-4">{liste}</div>
      </details>
      <div className="surface-v8 hidden h-full flex-col gap-2.5 rounded-[10px] border border-white/[0.07] bg-night p-5 md:flex">
        <h2 className="flex items-baseline justify-between gap-3 text-[11px] font-medium tracking-[0.12em] text-mist uppercase">
          <span>Conditions communes</span>{' '}
          <span className="font-mono text-[11px] font-normal tracking-normal normal-case tabular-nums">
            {n} sur {conditions.length} remplies
          </span>
        </h2>
        {liste}
      </div>
    </section>
  )
}
