# Actus

Ces fichiers sont lus par l'application, sans la republier.

- `titres.json` : titres, liens et dates relevés chaque heure dans les flux RSS publics de DirtFish, Motorsport.com, Autosport, RallySport Mag et France Racing (`outils/titres.mjs`). Aucun texte d'article n'est copié : le lecteur va le lire sur le site d'origine.
- `articles.json` : courts articles rédigés chaque jour par Claude, une intelligence artificielle, avec leurs propres mots et leurs sources. `node outils/verifie.mjs` contrôle la forme.
- `outils/reperes.json` : identifiants des voitures et des rallyes utilisables dans un article.

Un éditeur qui ne souhaite plus voir ses titres ici peut ouvrir un ticket : son flux sera retiré.
