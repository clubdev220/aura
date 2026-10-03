# Tests de bout en bout

Scripts Python (bibliothèque standard uniquement) qui testent le site **en marche** comme un navigateur sans JavaScript :
pages, droits par rôle, formulaires (server actions), reçus PDF, exports.

- À lancer **depuis la racine du projet** (ils exécutent du code Prisma avec `npx tsx` et lisent le `.env`).
- Ils créent des comptes de test (`@…aura.test`) dans la base du `.env` puis les suppriment ; ne jamais les lancer sur la base de production.
- Adresse du site : variable `AURA_BASE` (par défaut `http://localhost:3025`), site lancé en mode production
  (`npm run build` puis `AUTH_TRUST_HOST=true npx next start -p 3025`).

```bash
for t in tests_integration tests_lot_a tests_lot_b tests_lot_c tests_lot_d; do python3 tests/e2e/$t.py | grep -E "ÉCHEC|RÉSULTAT"; done
```
