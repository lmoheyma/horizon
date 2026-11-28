import { useEffect, useState } from 'react'

// « Sur cette page » : les titres de l'onglet Comprendre, l'actif suit la lecture.
export function SurCettePage({ sections }: { sections: { id: string; texte: string }[] }) {
  const [actif, setActif] = useState(sections[0]?.id)
  useEffect(() => {
    // jsdom (et vieux navigateurs) : pas d'IntersectionObserver, la liste reste statique.
    if (typeof IntersectionObserver === 'undefined') return
    const vus = new Set<string>()
    const obs = new IntersectionObserver(
      (entrees) => {
        for (const e of entrees) e.isIntersecting ? vus.add(e.target.id) : vus.delete(e.target.id)
        const premier = sections.find((s) => vus.has(s.id))
        if (premier) setActif(premier.id)
      },
      { rootMargin: '-80px 0px -60% 0px' },
    )
    for (const s of sections) {
      const el = document.getElementById(s.id)
      if (el) obs.observe(el)
    }
    return () => obs.disconnect()
  }, [sections])
  if (!sections.length) return <div className="hidden xl:block" />
  return (
    <nav aria-label="Sur cette page" className="sticky top-0 hidden max-h-screen self-start overflow-auto overscroll-contain py-10 pr-6 xl:block">
      <p className="pb-3 text-[11px] font-medium text-[#5C606D]">Sur cette page</p>
      <ul className="flex flex-col gap-2 text-[12px]">
        {sections.map((s) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              aria-current={s.id === actif ? 'true' : undefined}
              className={`block rounded-[4px] py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember ${s.id === actif ? 'font-medium text-bone' : 'text-[#6B6F7C] hover:text-bone'}`}
            >
              {s.texte}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
