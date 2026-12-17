# Amani Pro

## Git

- Partir de `origin/main` à jour. Une fonctionnalité, une branche dédiée, un seul commit et une seule PR vers `main`.
- Aucune modification directe sur `main`. Utiliser l’identité Git configurée par le propriétaire. Aucun co-auteur dans les commits et les PR.
- Corriger une fonctionnalité dans sa PR par amendement du commit. Vérifier la tête distante avant toute mise à jour avec `--force-with-lease`. Ne jamais réécrire une branche partagée.
- Vérifier le diff, les tests, la cible et le nombre de commits. Décrire les limites de la vérification dans la PR.

## Répartition

Codex travaille sur les services, les contrats de données, la navigation, la configuration Android et les tests d’intégration. Claude travaille sur les écrans, les composants, la typographie et l’accessibilité. Se coordonner avant de toucher aux dépendances et aux fichiers communs. Chacun utilise son propre dossier de travail.

## Périmètre

Ce dépôt public contient uniquement Amani Pro. Le projet patient est séparé. Consulter les contrats du serveur en lecture seule sans cloner les dépôts de l’organisation. Ne publier ni code privé, ni réponses réelles, ni identifiants, ni clés, ni documents de patients ou de professionnels.

Tester avec des personnes et documents fictifs. Ne pas déclencher d’alerte réelle, de paiement ou de retrait. Ne pas produire ni transmettre d’APK sans demande. Garder Firebase et les animations hors du lot initial.
