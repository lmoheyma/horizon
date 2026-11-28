// Contenu pedagogique : statique, mais reserve aux eleves connectes.
import { Hono } from 'hono'
import { sansPrefixeIntra } from '../../partage/docs.js'
import { docsDuSlugIntra, listeDocs, pageDocs } from '../docs/registre.js'
import type { Env } from '../app.js'
import { exigerSession } from './session.js'

export const docs = new Hono<Env>()

docs.get('/docs', async (c) => {
  if ((await exigerSession(c)) === null) return c.json({ erreur: 'non_connecte' }, 401)
  return c.json({ projets: listeDocs() })
})

docs.get('/docs/:projet', async (c) => {
  if ((await exigerSession(c)) === null) return c.json({ erreur: 'non_connecte' }, 401)
  const p = docsDuSlugIntra(c.req.param('projet'))
  return p ? c.json(p) : c.json({ erreur: 'introuvable' }, 404)
})

docs.get('/docs/:projet/:slug', async (c) => {
  if ((await exigerSession(c)) === null) return c.json({ erreur: 'non_connecte' }, 401)
  const p = pageDocs(sansPrefixeIntra(c.req.param('projet')), c.req.param('slug'))
  return p ? c.json(p) : c.json({ erreur: 'introuvable' }, 404)
})
