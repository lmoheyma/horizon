import { useEffect, useState } from 'react'
import { ErreurHttp } from './api'
import { useRelecture } from './composants/BandeauDegrade'
import { useSession } from './useSession'

/**
 * Lecture d'un ecran : `d` vaut undefined pendant le chargement, 'incident' si l'intra ou le
 * reseau est en erreur. Un 401 recharge la session. Perime : relecture discrete toutes les 30 s,
 * la vue reste affichee et un echec garde la valeur perimee. `actualiser` relit sans squelette.
 */
export function useEcran<T extends { perime: unknown }>(lire: () => Promise<T>) {
  const { recharger } = useSession()
  const [d, setD] = useState<T | undefined | 'incident'>(undefined)
  const [actualisation, setActualisation] = useState(false)
  const charger = (discret: boolean) => {
    if (discret) setActualisation(true)
    else setD(undefined)
    lire()
      .then(setD, (e) => {
        if (e instanceof ErreurHttp && e.status === 401) recharger()
        else if (!discret) setD('incident')
      })
      .finally(() => setActualisation(false))
  }
  useEffect(() => charger(false), [])
  useRelecture(d !== undefined && d !== 'incident' && d.perime !== null, () =>
    lire().then(setD, (e) => e instanceof ErreurHttp && e.status === 401 && recharger()),
  )
  return { d, charger: () => charger(false), actualiser: () => charger(true), actualisation }
}
