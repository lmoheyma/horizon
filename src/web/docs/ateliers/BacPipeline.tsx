import { useState } from 'react'
import { decouper, ERREUR_SYNTAXE } from './pipeline'

const EXEMPLES = ['ls', 'ls -l | wc -l', 'cat f | sort | uniq -c | sort -rn | head -3']
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember'

const Fleche = () => (
  <svg viewBox="0 0 56 10" width="56" height="10" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M0 5h50" /><path d="M46 1l5 4-5 4" />
  </svg>
)
const Lien = ({ libelle }: { libelle: string }) => (
  <div className="flex min-w-16 shrink-0 flex-col items-center justify-center gap-1 px-1.5 font-mono text-[11px] text-ember">
    <Fleche /><span className="h-3.5">{libelle}</span>
  </div>
)
const Terminal = () => (
  <div className="grid shrink-0 place-items-center rounded-md border border-dashed border-rule px-3 text-label text-mist">terminal</div>
)
const Chiffre = ({ n, mot, plur }: { n: number; mot: string; plur?: boolean }) => (
  <span><b className="font-display text-xl font-semibold text-bone tabular-nums">{n}</b> {mot}{plur && n > 1 ? 's' : ''}</span>
)

export function BacPipeline() {
  const [ligne, setLigne] = useState('cat notes.txt | grep todo | wc -l')
  const r = decouper(ligne)
  const n = r.ok ? r.commandes.length : 0
  const pipes = Math.max(0, n - 1)

  return (
    <div className="my-6 overflow-hidden rounded-md border border-rule bg-ink">
      <div className="flex min-h-[46px] items-center gap-2.5 border-b border-rule px-3.5 py-2 text-body">
        <span className="font-medium text-bone">Atelier</span>
        <span className="text-mist">·</span>
        <span className="text-mist">Dessine un pipeline</span>
      </div>
      <div className="p-3.5">
        <label className="flex h-11 items-center gap-2.5 rounded-sm border border-rule bg-night px-3.5 focus-within:border-ember">
          <span aria-hidden="true" className="font-mono text-mist">$</span>
          <input
            name="commande" autoComplete="off"
            value={ligne} onChange={(e) => setLigne(e.target.value)} spellCheck={false} aria-label="Commande"
            className="min-w-0 flex-1 bg-transparent font-mono text-body text-bone outline-none"
          />
        </label>
        <p className="mt-2 text-label text-mist">Les quotes ne sont pas interprétées ici.</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {EXEMPLES.map((e) => (
            <button key={e} type="button" onClick={() => setLigne(e)} className={`h-7 cursor-pointer rounded-sm border border-rule px-2.5 font-mono text-label text-mist hover:text-bone ${focus}`}>{e}</button>
          ))}
        </div>

        {!r.ok ? (
          <div role="alert" className="mt-4 rounded-md border border-rose/30 bg-night px-3.5 py-3 text-body text-mist">
            {r.erreur === ERREUR_SYNTAXE
              ? <code translate="no" className="font-mono text-rose">bash: {r.erreur}</code>
              : <p>{r.erreur}</p>}
          </div>
        ) : n > 0 && (
          <>
            <div data-dessin="" className="mb-2.5 mt-5 flex items-stretch overflow-x-auto pb-1.5">
              <Terminal /><Lien libelle="" />
              {r.commandes.map((c, i) => (
                <div key={i} className="flex items-stretch">
                  <div translate="no" className="min-w-[120px] rounded-md border border-rule bg-night px-3 py-2.5 font-mono">
                    <b className="text-[13.5px] font-medium text-bone">{c.nom}</b>
                    <div className="mt-1 min-h-4 text-[11.5px] text-mist">{c.args}</div>
                  </div>
                  <Lien libelle={i < n - 1 ? `pipe ${i + 1}` : ''} />
                </div>
              ))}
              <Terminal />
            </div>
            <div data-resume="" className="flex flex-wrap gap-x-5 gap-y-1 text-body text-mist">
              <Chiffre n={n} mot="fork" plur />
              <Chiffre n={pipes} mot="pipe" plur />
              <span><b className="font-display text-xl font-semibold text-bone tabular-nums">{2 * pipes}</b> fd à fermer dans le parent</span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
