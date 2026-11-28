import { useEffect, useState } from 'react'
import type { Projets as Donnees } from '../../partage/ecrans'
import { ErreurHttp, lireProjets } from '../api'
import { BandeauDegrade, useRelecture } from '../composants/BandeauDegrade'
import { BarreHaute } from '../composants/BarreHaute'
import { TitreGroupe } from '../composants/FileDeProjets'
import { useSession } from '../useSession'
import { Objectif } from '../projets/Objectif'
import { Incident } from './Incident'

export function Projets() {
  const { recharger } = useSession()
  const [d, setD] = useState<Donnees | undefined | 'incident'>(undefined)
  const charger = () => {
    setD(undefined)
    lireProjets().then(setD, (e) => {
      if (e instanceof ErreurHttp && e.status === 401) recharger()
      else setD('incident')
    })
  }
  useEffect(charger, [])
  // Perime : relecture discrete, la vue reste affichee ; un echec garde la valeur perimee.
  useRelecture(d !== undefined && d !== 'incident' && d.perime !== null, () =>
    lireProjets().then(setD, (e) => e instanceof ErreurHttp && e.status === 401 && recharger()),
  )
  if (d === 'incident') return <Incident reessayer={charger} />
  return (
    <>
      <BarreHaute />
      {d ? <Corps d={d} /> : <Squelette />}
    </>
  )
}

function Corps({ d }: { d: Donnees }) {
  const { me } = useSession()
  return (
    <main id="contenu-principal" className="pb-40 md:pb-12">
      {d.perime && <BandeauDegrade age={d.perime.age} />}
      <Objectif login={me.login} rncp={d.rncp} file={d} />
      <p className="mx-auto w-full max-w-[1160px] px-5 py-8 text-[12.5px] text-mist/80 md:px-10">
        Règles de l’intra du {new Date(d.rncp.reglesDu).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} · l’intra et gcc.42.fr font foi
      </p>
    </main>
  )
}

// Les groupes sont la, les lignes arrivent ; on dit qu'on lit l'intra.
function Squelette() {
  const barre = 'h-3.5 rounded-[4px] bg-night'
  const ligne = 'flex h-12 items-center justify-between gap-4 border-t border-white/[0.06] motion-safe:animate-pulse'
  return (
    <main id="contenu-principal" className="mx-auto flex w-full max-w-[1160px] flex-col gap-8 px-5 py-8 pb-24 md:px-10 md:pb-12">
      <p role="status" className="text-[13.5px] text-mist">
        Lecture de l'intra…
      </p>
      <div className="flex min-w-0 flex-col gap-8">
        <section>
          <TitreGroupe>En cours</TitreGroupe>
          <div className={ligne}>
            <div className={`${barre} w-55 max-w-full`} />
            <div className={`${barre} w-12`} />
          </div>
        </section>
        <section>
          <TitreGroupe>Inscriptible maintenant</TitreGroupe>
          {['w-45', 'w-60'].map((w) => (
            <div key={w} className={ligne}>
              <div className="flex min-w-0 items-center gap-4">
                <span aria-hidden="true" className="size-4 shrink-0 rounded-[4px] border border-white/[0.08]" />
                <div className={`${barre} max-w-full ${w}`} />
              </div>
              <div className={`${barre} w-12`} />
            </div>
          ))}
        </section>
      </div>
    </main>
  )
}
