import { useMemo } from 'react'
import type { Projets } from '../../partage/ecrans'
import { joursPourOption } from '../../partage/rncp/chemin'
import { OPTIONS, type OptionId } from '../../partage/rncp/regles'
import { semaines } from './Chemin'
import { ecart } from './ChoixObjectif'

// `cote` : colonne à droite du chemin (cartes empilées) ; sinon trois cartes en ligne.
export function AutresOptions({ courante, rncp, choisir, cote = false, classe = '' }: { courante: OptionId; rncp: Projets['rncp']; choisir: (id: OptionId) => void; cote?: boolean; classe?: string }) {
  const autres = useMemo(() => {
    const l = OPTIONS.filter((o) => o.id !== courante).map((o) => ({ o, jours: joursPourOption(o, rncp.etudiant, rncp.catalogue), ecart: ecart(o.id, rncp) }))
    // Impossible (null) en dernier.
    return l.sort((a, b) => (a.jours ?? Infinity) - (b.jours ?? Infinity))
  }, [courante, rncp])
  return (
    <section className={`flex flex-col gap-4 ${cote ? 'lg:pt-1' : ''} ${classe}`}>
      <h2 className="titre-point font-titre text-[22px] leading-[1.1] font-extrabold tracking-[-0.03em] text-balance text-bone lowercase md:text-[24px]">
        Les autres options
      </h2>
      <ul className={cote ? 'grid gap-3 md:grid-cols-3 lg:grid-cols-1' : 'grid gap-3.5 md:grid-cols-3'}>
        {autres.map(({ o, jours, ecart }, i) => (
          <li key={o.id} className="surface-v8 flex flex-col justify-between gap-3 rounded-[8px] border border-white/[0.06] bg-night p-5 transition-colors hover:border-white/[0.12]">
            <div className="flex flex-col gap-2">
              <p className="flex items-center justify-between gap-2 text-[11px] font-medium tracking-[0.12em] text-mist uppercase">
                <span>
                  {o.titre} · {o.equivalent}
                </span>
                {i === 0 && jours !== null && (
                  <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-normal text-ember normal-case">
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-ember" />
                    la plus proche
                  </span>
                )}
              </p>
              <h3 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-bone">{o.nom}</h3>
              <p className="text-[13px] leading-snug text-mist">{ecart}</p>
              <p className="text-[12.5px] text-mist/85">
                {jours === null ? 'Chemin impossible avec les projets disponibles.' : jours === 0 ? 'Aucun projet à ajouter.' : `${semaines(jours).replace(/^./, (c) => c.toUpperCase())} de projets.`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => choisir(o.id)}
              className="cursor-pointer self-start rounded-[8px] border border-white/[0.1] bg-raised px-3.5 py-1.5 text-[13px] font-medium text-bone transition-colors hover:border-white/[0.18] hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
            >
              Choisir cet objectif
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
