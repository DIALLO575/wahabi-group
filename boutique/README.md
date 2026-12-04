# Boutique WAHABI RETAIL (intégrée à wahabifils.com)

La boutique est une section du site institutionnel, servie sous `/boutique/`.
Les sources éditables sont dans `data/site.json` et `data/products.json`.

## Génération locale

Depuis la racine `projects/wahabi-group/` :

```bash
node boutique/tools/build.mjs
```

Le générateur écrit l'accueil `/boutique/`, le catalogue `/boutique/catalogue/`,
les fiches `/boutique/produit/<slug>/`, le panier `/boutique/panier/` et les
ressources dans `/boutique/assets/`. Le numéro WhatsApp `224614095400` est déjà
configuré. Les tarifs/produits restent des données de démonstration à confirmer.

Le panier demeure dans le navigateur (`localStorage`) ; aucune base de données ni
paiement n'est utilisé.
