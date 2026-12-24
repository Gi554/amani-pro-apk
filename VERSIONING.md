# Versions Android d’Amani Pro

Même fonctionnement que dans Amani Patient, avec une numérotation propre à ce dépôt.

## Préparer une version

1. Mettre à jour ensemble la version dans `app.json`, `package.json` et `package-lock.json`. Le `versionCode` de `app.json` est un plancher : ne jamais l’afficher.
2. Depuis `main`, lancer **Android Pro preview**. Pour un essai interne, laisser `testers` désactivé. L’APK et son empreinte portent le même nom, par exemple `Amani-Pro-0.2.0-12.apk` et `Amani-Pro-0.2.0-12.sha256`.
3. Pour les testeurs, cocher `testers`. Une fois l’APK vérifié et déposé, le commit reçoit le tag `v0.2.0`. Un tag existant n’est jamais déplacé : pour une nouvelle livraison, augmenter la version. Ce tag n’envoie rien et ne publie rien.
4. Les fichiers expirent après sept jours. Conserver l’APK distribué et son empreinte.

## Numérotation

Chaque compilation réserve un tag `android-build/N`, sans jamais réutiliser un numéro. Ne pas supprimer ni réécrire ces tags. Un échec peut laisser un trou. Sans réservation, une compilation automatique échoue au lieu de reprendre un ancien numéro.

`node scripts/android-version.cjs reserve` s’exécute après prebuild et avant Gradle, sur `main`, avec un jeton `contents: write`. Gradle consomme la réservation une seule fois. Le cache de configuration Gradle reste désactivé.

## Affichage

`versionLabel`, dans `src/services/appVersion.ts`, lit l’application réellement installée : « Version 0.2.0 (12) ». Il vaut `null` si la version est inconnue. Il s’affiche en bas de Mon espace.
