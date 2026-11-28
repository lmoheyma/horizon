import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import type { Projets } from '../../partage/ecrans'
import type { Plan } from '../../partage/rncp/types'
import { evaluer } from '../../partage/rncp/evaluer'
import { OPTIONS, type OptionId } from '../../partage/rncp/regles'
import { FileDeProjets } from '../composants/FileDeProjets'
import { AutresOptions } from './AutresOptions'
import { Blocs, Jauge } from './Blocs'
import { ChoixObjectif, ecart } from './ChoixObjectif'
import { niveau } from '../format'
import { Chemin } from './Chemin'
import { Coche, Conditions } from './Conditions'
import { Simulateur } from './Simulateur'
import { TroncCommun } from './TroncCommun'
import { ecrireObjectif, ecrirePlan, lireObjectif, lirePlan } from './stockage'

export function Objectif({ login, rncp, file }: { login: string; rncp: Projets['rncp']; file?: Pick<Projets, 'enCours' | 'inscriptibles' | 'ensuite'> }) {
  const [id, setId] = useState<OptionId | null>(() => lireObjectif(login))
  const [plan, setPlan] = useState(() => lirePlan(login))
  const changer = (suivant: Plan) => {
    ecrirePlan(login, suivant)
    setPlan(suivant)
  }
  const mettreDansLePlan = (slugs: string[]) => changer({ ...Object.fromEntries(slugs.map((s) => [s, 100 as const])), ...plan })
  // Entree de la palette : l'etat de navigation { ajouter: <slug> } met le projet au plan (s'il est au
  // catalogue et pas valide), puis s'efface. Un etat, pas une query : un lien d'un autre site ne peut pas le poser.
  // Relu a chaque changement de cet etat : la palette peut y renvoyer alors que l'ecran est deja monte.
  const [params, setParams] = useSearchParams()
  const simulateur = params.get('vue') === 'simulateur'
  // Ouvert depuis cet écran : fermer revient en arrière, sinon le simulateur resterait dans l'historique (deux « Retour »).
  const ouvertIci = useRef(false)
  // Le bouton cliqué disparaît avec la vue : le focus va au titre de la vue suivante plutôt que sur <body>.
  const focusTitre = useRef(false)
  useEffect(() => {
    if (!simulateur) ouvertIci.current = false
    if (!focusTitre.current) return
    focusTitre.current = false
    const titre = document.querySelector<HTMLElement>('#contenu-principal h1')
    if (!titre) return
    if (!titre.hasAttribute('tabindex')) titre.setAttribute('tabindex', '-1')
    titre.focus()
  }, [id, simulateur])
  const ouvrirSimulateur = () => {
    ouvertIci.current = true
    focusTitre.current = true
    setParams((p) => {
      const suivant = new URLSearchParams(p)
      suivant.set('vue', 'simulateur')
      return suivant
    })
  }
  const fermerSimulateur = () => {
    focusTitre.current = true
    if (ouvertIci.current) {
      ouvertIci.current = false
      navigate(-1)
      return
    }
    setParams(
      (p) => {
        const suivant = new URLSearchParams(p)
        suivant.delete('vue')
        suivant.delete('onglet')
        suivant.delete('q')
        return suivant
      },
      { replace: true },
    )
  }
  const location = useLocation()
  const navigate = useNavigate()
  const ajouter: unknown = (location.state as { ajouter?: unknown } | null)?.ajouter
  useEffect(() => {
    if (typeof ajouter !== 'string') return
    if (rncp.catalogue.some((p) => p.slug === ajouter) && rncp.etudiant.valides[ajouter] === undefined) mettreDansLePlan([ajouter])
    navigate(location.pathname + location.search + location.hash, { replace: true, state: null })
  }, [ajouter])
  const choisir = (o: OptionId) => {
    focusTitre.current = true
    ecrireObjectif(login, o)
    setId(o)
  }
  // File d'inscription : seulement tant qu'aucun objectif n'est choisi (ensuite, le chemin et le simulateur la remplacent).
  const queue = file && (
    <div className="mx-auto w-full max-w-[1160px] px-5 py-8 md:px-10">
      <FileDeProjets file={file} />
    </div>
  )
  if (id === null)
    return (
      <>
        <ChoixObjectif rncp={rncp} choisir={choisir} />
        {queue}
      </>
    )
  const option = OPTIONS.find((o) => o.id === id)!
  const ev = evaluer(option, rncp.etudiant, plan, rncp.catalogue)
  const acquis = evaluer(option, rncp.etudiant, {}, rncp.catalogue)
  const learner = rncp.etudiant.grade === 'Learner'
  if (simulateur) return <Simulateur option={option} rncp={rncp} plan={plan} changer={changer} fermer={fermerSimulateur} />
  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-7 px-5 pt-8 md:px-10">
      <div className="grid gap-4 lg:grid-cols-12">
        <section className="surface-v8 flex flex-col justify-between gap-7 rounded-[10px] border border-white/[0.07] bg-night p-6 md:p-7 lg:col-span-8 lg:p-8">
          <div className="flex flex-col gap-3">
            <p className="text-[11px] font-medium tracking-[0.12em] text-mist uppercase">
              Ton objectif · {option.titre} · {option.equivalent}
            </p>
            <h1
              aria-label={`${option.titre} · ${option.nom}`}
              className="titre-point font-titre text-[32px] leading-[1.06] font-extrabold tracking-[-0.035em] text-balance text-bone lowercase md:text-[42px]"
            >
              {option.nom}
            </h1>
            {acquis.valide ? (
              <div className="flex flex-col gap-1">
                <p className="flex items-center gap-2 font-display text-[17px] font-semibold text-ember">
                  <Coche classe="text-ember" label={null} />
                  Titre atteint
                </p>
                <p className="text-[14px] text-mist">Tu remplis toutes les conditions. Vérifie sur gcc.42.fr, puis fais ta demande sur l’intra.</p>
              </div>
            ) : (
              <p className="text-[15px] text-bone/90">{ev.valide ? 'Avec ton plan, le titre est atteint.' : ecart(option.id, rncp, plan)}</p>
            )}
          </div>
          <div className="flex flex-col gap-2.5 border-t border-white/[0.06] pt-5">
            <p className="flex items-baseline justify-between text-[13px] text-mist">
              <span className="text-[11px] font-medium tracking-[0.1em] uppercase">Level</span>
              <span className="font-mono text-[14px] font-medium text-bone tabular-nums">
                {niveau(ev.level)} / {option.level}
              </span>
            </p>
            <Jauge valide={rncp.etudiant.level} plan={ev.level} min={option.level} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={ouvrirSimulateur}
              className="cursor-pointer rounded-[8px] bg-bone px-4 py-2 text-[13.5px] font-medium text-ink transition-colors hover:bg-bone/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
            >
              Ouvrir le simulateur
            </button>
            <button
              type="button"
              onClick={() => {
                focusTitre.current = true
                setId(null)
              }}
              className="cursor-pointer rounded-[8px] border border-white/[0.09] px-4 py-2 text-[13.5px] text-mist transition-colors hover:border-white/[0.18] hover:text-bone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
            >
              Changer d’objectif
            </button>
          </div>
        </section>
        <Conditions conditions={ev.conditions} classe="lg:col-span-4" />
      </div>
      {file && learner && <TroncCommun file={file} option={option} catalogue={rncp.catalogue} />}
      <Blocs valides={acquis.blocs} blocs={ev.blocs} catalogue={rncp.catalogue} />
      {acquis.valide ? (
        <AutresOptions courante={option.id} rncp={rncp} choisir={choisir} />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-12">
          <Chemin
            key={option.id}
            option={option}
            rncp={rncp}
            plan={plan}
            mettreDansLePlan={mettreDansLePlan}
            classe="surface-v8 rounded-[10px] border border-white/[0.07] bg-night p-5 md:p-7 lg:col-span-8"
          />
          <AutresOptions courante={option.id} rncp={rncp} choisir={choisir} cote classe="lg:col-span-4" />
        </div>
      )}
    </div>
  )
}
