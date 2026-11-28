import { OPTIONS, type OptionId } from '../../partage/rncp/regles'
import { evaluer } from '../../partage/rncp/evaluer'
import type { Projets } from '../../partage/ecrans'
import type { Plan } from '../../partage/rncp/types'

export const niveau = (n: number) => n.toFixed(2)

// Ecart d'un titre pour un plan (vide par defaut), en une phrase.
export function ecart(id: OptionId, r: Projets['rncp'], plan: Plan = {}): string {
  const option = OPTIONS.find((o) => o.id === id)!
  const ev = evaluer(option, r.etudiant, plan, r.catalogue)
  const blocs = ev.blocs.filter((b) => !b.rempli).length
  const levels = Math.max(0, option.level - ev.level)
  const sur = `${blocs} bloc${blocs > 1 ? 's' : ''} sur ${option.blocs.length}`
  if (ev.valide) return 'Titre atteint.'
  if (levels > 0 && blocs === 0) return `Il te manque ${niveau(levels)} de level.`
  if (levels > 0) return `Il te manque ${niveau(levels)} de level et ${blocs === option.blocs.length ? `les ${blocs} blocs` : sur}.`
  if (blocs > 0) return `Level atteint, il te manque encore ${sur}.`
  if (ev.conditions.some((c) => c.etat === 'a_verifier')) return 'Level et blocs atteints, certaines conditions restent à vérifier sur gcc.42.fr.'
  return 'Level et blocs atteints, vérifie les autres conditions.'
}

export function ChoixObjectif({ rncp, choisir }: { rncp: Projets['rncp']; choisir: (id: OptionId) => void }) {
  return (
    <section className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-5 pt-8 md:px-10">
      <div className="flex flex-col gap-2">
        <p className="text-[11px] font-medium tracking-[0.12em] text-mist uppercase">Objectif RNCP</p>
        <h1 className="font-titre text-[32px] leading-[1.08] font-extrabold tracking-[-0.035em] text-balance text-bone lowercase md:text-[40px]">
          Quel titre viser&nbsp;<span className="text-ember">?</span>
        </h1>
      </div>
      <div className="grid gap-3.5 md:grid-cols-2">
        {OPTIONS.map((o) => {
          const atteint = evaluer(o, rncp.etudiant, {}, rncp.catalogue).valide
          return (
            <div key={o.id} className="surface-v8 flex flex-col justify-between gap-4 rounded-[8px] border border-white/[0.06] bg-night p-5 transition-colors hover:border-white/[0.12]">
              <div className="flex flex-col gap-2">
                <p className="flex items-center justify-between gap-2 text-[11px] font-medium tracking-[0.12em] text-mist uppercase">
                  <span>
                    {o.titre} · {o.equivalent}
                  </span>
                  <span className="font-mono text-[11px] tracking-normal text-mist/80 normal-case">lvl {o.level}</span>
                </p>
                <h2 className="font-display text-[20px] font-semibold tracking-[-0.02em] text-bone">{o.nom}</h2>
                <p className="text-[13.5px] leading-relaxed text-mist">{ecart(o.id, rncp)}</p>
              </div>
              <button
                type="button"
                onClick={() => choisir(o.id)}
                className="cursor-pointer self-start rounded-[8px] border border-white/[0.1] bg-raised px-4 py-2 text-[13.5px] font-medium text-bone transition-colors hover:border-white/[0.18] hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
              >
                {/* Un titre deja atteint ne se « vise » plus : on y va pour le detail. */}
                {atteint ? 'Voir le détail' : 'Viser ce titre'}
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}
