import { useEffect, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router'
import { lireMe, type Me } from './api'
import { sections } from './composants/BarreHaute'
import { Onglets } from './composants/Onglets'
import { Palette } from './composants/Palette'
import { Accueil } from './ecrans/Accueil'
import { Cluster } from './ecrans/Cluster'
import { ComprendreIndexEcran, ComprendrePageEcran, ComprendreProjetEcran } from './ecrans/Comprendre'
import { Confidentialite } from './ecrans/Confidentialite'
import { Connexion } from './ecrans/Connexion'
import { Incident } from './ecrans/Incident'
import { Progression } from './ecrans/Progression'
import { Projets } from './ecrans/Projets'
import { SessionProvider } from './session'
import { useTitre } from './titre'
import { OuvrirPalette } from './usePalette'

// /docs/:projet(/:slug) devient /comprendre/:projet(/:slug), en gardant les segments, la query et l’ancre.
// useParams decode les segments : on les reencode, sinon « %3F » ou « ..%2F » changeraient la destination.
function VersComprendre() {
  const { projet, slug } = useParams()
  const { search, hash } = useLocation()
  const segments = [projet, slug].filter((x) => x !== undefined && x !== '').map((x) => encodeURIComponent(x!))
  return <Navigate to={['/comprendre', ...segments].join('/') + search + hash} replace />
}

// Titre de section ; placé avant <Routes>, son effet passe avant celui des pages de Comprendre, qui le précisent.
function TitreDeSection() {
  const { pathname } = useLocation()
  useTitre(sections.find((s) => s.chemin === pathname)?.nom ?? (pathname === '/confidentialite' ? 'Confidentialité' : ''))
  return null
}

export function Itineraire() {
  return (
    <>
    <TitreDeSection />
    <Routes>
      <Route path="/" element={<Accueil />} />
      <Route path="/projets" element={<Projets />} />
      <Route path="/progression" element={<Progression />} />
      <Route path="/cluster" element={<Cluster />} />
      <Route path="/comprendre" element={<ComprendreIndexEcran />} />
      <Route path="/comprendre/:projet" element={<ComprendreProjetEcran />} />
      <Route path="/comprendre/:projet/:slug" element={<ComprendrePageEcran />} />
      <Route path="/confidentialite" element={<Confidentialite />} />
      <Route path="/aide" element={<Navigate to="/comprendre" replace />} />
      <Route path="/docs" element={<VersComprendre />} />
      <Route path="/docs/:projet" element={<VersComprendre />} />
      <Route path="/docs/:projet/:slug" element={<VersComprendre />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  )
}

export function App() {
  // undefined = chargement en cours, 'incident' = /api/me en erreur (503, reseau)
  const [me, setMe] = useState<Me | null | undefined | 'incident'>(undefined)
  // Chemin ou la session a expire (401 apres une session ouverte) ; null au premier chargement.
  const [retour, setRetour] = useState<string | null>(null)
  const connecteAvant = useRef(false)
  const charger = () => {
    const chemin = location.pathname + location.search
    setMe(undefined)
    setPalette(false)
    lireMe().then(
      (m) => {
        if (m === null && connecteAvant.current) setRetour(chemin)
        if (m !== null) connecteAvant.current = true
        setMe(m)
      },
      () => setMe('incident'),
    )
  }
  const [palette, setPalette] = useState(false)
  useEffect(charger, [])
  const connecte = me !== undefined && me !== null && me !== 'incident'
  // ⌘K / Ctrl+K : un seul ecouteur pour toute l'appli.
  useEffect(() => {
    if (!connecte) return
    const touche = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette(true)
      }
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  }, [connecte])
  // Publique : lisible avant de se connecter, sans attendre /api/me.
  if (location.pathname === '/confidentialite' && !connecte) return <Confidentialite />
  if (me === undefined) return null
  if (me === null) return <Connexion retour={retour} />
  if (me === 'incident') return <Incident reessayer={charger} />
  return (
    <SessionProvider valeur={{ me, recharger: charger }}>
    <BrowserRouter>
    <OuvrirPalette value={() => setPalette(true)}>
      <a
        href="#contenu-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-sm focus:bg-ember focus:px-3 focus:py-2 focus:text-body focus:font-medium focus:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bone"
      >
        Aller au contenu principal
      </a>
      <Itineraire />
      <Onglets />
      {palette && <Palette fermer={() => setPalette(false)} />}
    </OuvrirPalette>
    </BrowserRouter>
    </SessionProvider>
  )
}
