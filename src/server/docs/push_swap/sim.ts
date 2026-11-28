// Simulateur d'experience pour les pages push_swap (carte, annexe A, sim.awk) : applique une suite d'operations
// ecrite a la main et affiche les piles et le compte. Ne dit jamais si `a` est triee (ruling du plan) : c'est le travail du checker.
export const SIM = `cat > sim.awk <<'EOF'
# sim.awk : applique une suite d'operations donnee et compte. Ne choisit rien, ne trie rien.
# Le premier nombre de PILE est le sommet de a. Aucune verification de PILE : ce n'est pas un parseur.
function montre(   i, s) {
	s = "a:"; for (i = 1; i <= na; i++) s = s " " a[i]
	s = s "  |  b:"; for (i = 1; i <= nb; i++) s = s " " b[i]
	return s
}
function sw(t,  n,   x) { if (n < 2) return; x = t[1]; t[1] = t[2]; t[2] = x }
function rot(t, n,   i, x) { if (n < 2) return; x = t[1]; for (i = 1; i < n; i++) t[i] = t[i + 1]; t[n] = x }
function rrot(t, n,  i, x) { if (n < 2) return; x = t[n]; for (i = n; i > 1; i--) t[i] = t[i - 1]; t[1] = x }
BEGIN {
	na = split(PILE, a, " "); nb = 0; total = 0
	split("sa sb ss pa pb ra rb rr rra rrb rrr", noms, " ")
	for (k in noms) { connu[noms[k]] = 1; cpt[noms[k]] = 0 }
	if (TRACE) print "init      " montre()
}
{
	op = $0
	if (!(op in connu)) { printf "ligne %d : operation inconnue [%s]\\n", NR, op; inconnue = 1; exit 2 }
	if (op == "sa" || op == "ss") sw(a, na)
	if (op == "sb" || op == "ss") sw(b, nb)
	if (op == "ra" || op == "rr") rot(a, na)
	if (op == "rb" || op == "rr") rot(b, nb)
	if (op == "rra" || op == "rrr") rrot(a, na)
	if (op == "rrb" || op == "rrr") rrot(b, nb)
	if (op == "pa" && nb > 0) { for (i = na; i >= 1; i--) a[i + 1] = a[i]; a[1] = b[1]; na++; for (i = 1; i < nb; i++) b[i] = b[i + 1]; nb-- }
	else if (op == "pb" && na > 0) { for (i = nb; i >= 1; i--) b[i + 1] = b[i]; b[1] = a[1]; nb++; for (i = 1; i < na; i++) a[i] = a[i + 1]; na-- }
	cpt[op]++; total++
	if (TRACE) printf "%-9s %s\\n", op, montre()
}
END {
	if (inconnue) exit 2
	print "final     " montre()
	printf "operations : %d (", total
	for (k = 1; k <= 11; k++) if (cpt[noms[k]]) printf " %s=%d", noms[k], cpt[noms[k]]
	print " )"
}
EOF`

// Regex qui couvre toute la sortie, rien avant, rien apres. exacteMotif prend des lignes deja en regex ; exacte, du texte litteral.
export const echappe = (l: string) => l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export const exacteMotif = (lignes: string[]) => `(?<![\\s\\S])${lignes.join('\\n')}\\s*(?![\\s\\S])`
export const exacte = (lignes: string[]) => exacteMotif(lignes.map(echappe))
