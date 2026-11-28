import { useEffect, useRef, useState } from 'react'
import type { Question } from '../../partage/docs'
import { Texte } from './Texte'

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember'

// `actif` : faux quand le panneau est masque (le quiz reste monte pour garder ses reponses).
export function Quiz({ questions, surFin, revoir, surScore, actif = true }: {
  questions: Question[]
  surFin: (bonnes: number) => void
  revoir: (id: string) => void
  surScore?: (bonnes: number) => void
  actif?: boolean
}) {
  const [reponses, setReponses] = useState<number[]>([])
  const [choix, setChoix] = useState<number | null>(null)
  const [fini, setFini] = useState(false)
  const suivant = useRef<HTMLButtonElement>(null)
  const n = questions.length
  const i = reponses.length
  const q = questions[i]
  const juste = (k: number, r: number) => questions[k].bonne === r
  const bonnes = reponses.filter((r, k) => juste(k, r)).length + (choix !== null && q && juste(i, choix) ? 1 : 0)

  const repondre = (k: number) => {
    if (choix === null && q && k < q.options.length) setChoix(k)
  }
  const avancer = () => {
    const rep = [...reponses, choix as number]
    setReponses(rep)
    setChoix(null)
    if (rep.length === n) {
      setFini(true)
      surFin(rep.filter((r, k) => juste(k, r)).length)
    }
  }
  const recommencer = () => {
    setReponses([])
    setChoix(null)
    setFini(false)
  }

  useEffect(() => surScore?.(fini || choix !== null || i > 0 ? bonnes : 0), [bonnes, fini])
  useEffect(() => {
    if (choix !== null) suivant.current?.focus()
  }, [choix])
  const repondreRef = useRef(repondre)
  repondreRef.current = repondre
  useEffect(() => {
    if (!actif) return
    const touche = (e: KeyboardEvent) => {
      const cible = e.target instanceof Element ? e.target : null
      if (cible?.closest('input, textarea') || e.ctrlKey || e.metaKey || e.altKey) return
      if (/^[1-9]$/.test(e.key)) repondreRef.current(Number(e.key) - 1)
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [actif])

  const repondu = choix !== null
  const ok = repondu && q ? juste(i, choix) : false
  return (
    <div className="my-4">
      {!fini && (
        <>
          <p className="text-label text-mist tabular-nums">Question {i + 1} sur {n}</p>
          <div className="mt-2 flex gap-1" aria-hidden="true">
            {questions.map((_, k) => {
              const etat = k < i ? (juste(k, reponses[k]) ? 'bg-ember' : 'bg-rose') : k === i ? (repondu ? (ok ? 'bg-ember' : 'bg-rose') : 'bg-mist') : 'bg-rule'
              return <span key={k} className={`h-1 flex-1 rounded-full ${etat}`} />
            })}
          </div>
          <p className="mb-3 mt-5 text-heading text-bone"><Texte texte={q.question} /></p>
          <div className="flex flex-col gap-2">
            {q.options.map((o, k) => {
              const etat = !repondu ? 'border-rule hover:border-mist' : k === q.bonne ? 'border-ember bg-ember/10' : k === choix ? 'border-rose bg-rose/10' : 'border-rule opacity-60'
              return (
                <button key={k} type="button" disabled={repondu} onClick={() => repondre(k)} className={`flex cursor-pointer items-baseline gap-3 rounded-md border px-4 py-3 text-left text-body text-bone disabled:cursor-default ${etat} ${focus}`}>
                  <span className="font-mono text-label text-mist tabular-nums">{k + 1}</span>
                  <span><Texte texte={o} /></span>
                </button>
              )
            })}
          </div>
        </>
      )}
      <div aria-live="polite" className={fini ? '' : 'mt-4'}>
        {fini ? (
          <div className="flex flex-col items-start gap-4">
            <p className="font-display text-heading font-semibold text-bone">
              {bonnes === n ? 'Concept compris.' : `${bonnes} ${bonnes !== 1 ? 'bonnes réponses' : 'bonne réponse'} sur ${n}.`}
            </p>
            <button type="button" onClick={recommencer} className={`h-9 cursor-pointer rounded-sm border border-rule px-3 text-label text-bone hover:border-mist ${focus}`}>
              Recommencer
            </button>
          </div>
        ) : (
          repondu && (
            <div className="flex flex-col items-start gap-3">
              <p className="text-body text-mist"><strong className={ok ? 'font-semibold text-ember' : 'font-semibold text-rose'}>{ok ? 'Oui.' : 'Pas tout à fait.'}</strong> <Texte texte={q.explication} /></p>
              {q.revoir && (
                <button type="button" onClick={() => revoir(q.revoir as string)} className={`cursor-pointer rounded-sm text-body text-ember underline underline-offset-2 hover:text-bone ${focus}`}>
                  Revoir la section
                </button>
              )}
              <button ref={suivant} type="button" onClick={avancer} className={`h-9 cursor-pointer rounded-sm border border-rule px-3 text-label text-bone hover:border-mist ${focus}`}>
                {i + 1 < n ? 'Question suivante' : 'Voir le résultat'}
              </button>
            </div>
          )
        )}
      </div>
    </div>
  )
}
