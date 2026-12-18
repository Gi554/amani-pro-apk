# Amani Pro

Application Android des professionnels et référents spirituels qui accompagnent les utilisateurs d’[Amani Patient](https://github.com/Gi554/amani-apk). Les deux applications ont des installations et des sessions distinctes. Elles utilisent le même service distant.

## Objectif de la première version

Un praticien se connecte, vérifie ses demandes, publie un créneau, retrouve la réservation du patient et assure la séance. Le patient garde la maîtrise des informations qu’il partage. Les fonctions disponibles dépendent du rôle et des autorisations confirmées par le serveur.

## Plan de développement

P0 regroupe les fondations. P1 couvre les parcours de la première version et leur validation. P2 rassemble les extensions à cadrer après ces parcours. Suivre l’état réel dans les [tickets](https://github.com/Gi554/amani-pro-apk/issues).

| Priorité | Lot | Dépendances |
| --- | --- | --- |
| P0 | [1. Initialiser le projet Android et la configuration de test](https://github.com/Gi554/amani-pro-apk/issues/1) | Aucune |
| P0 | [2. Connecter les comptes professionnels et les référents](https://github.com/Gi554/amani-pro-apk/issues/2) | 1 |
| P0 | [3. Inscrire un professionnel ou un référent et suivre sa validation](https://github.com/Gi554/amani-pro-apk/issues/3) | 2 |
| P1 | [4. Afficher la journée de travail](https://github.com/Gi554/amani-pro-apk/issues/4) | 2 |
| P1 | [5. Gérer les demandes et les liens avec les patients](https://github.com/Gi554/amani-pro-apk/issues/5) | 2 |
| P1 | [6. Gérer les disponibilités et les rendez-vous](https://github.com/Gi554/amani-pro-apk/issues/6) | 2, 5 |
| P1 | [7. Consulter les informations partagées avec consentement](https://github.com/Gi554/amani-pro-apk/issues/7) | 5 et consentement |
| P1 | [8. Échanger des messages, vocaux et pièces jointes](https://github.com/Gi554/amani-pro-apk/issues/8) | 5 |
| P1 | [9. Assurer les séances audio et vidéo](https://github.com/Gi554/amani-pro-apk/issues/9) | 6, 8 |
| P1 | [10. Recevoir et prendre en charge les alertes autorisées](https://github.com/Gi554/amani-pro-apk/issues/10) | 2 et validation métier |
| P1 | [11. Configurer profil, tarifs et accès gratuit](https://github.com/Gi554/amani-pro-apk/issues/11) | 3 |
| P1 | [12. Synchroniser les notifications et protéger la confidentialité](https://github.com/Gi554/amani-pro-apk/issues/12) | 2 et configuration push pour les notifications à distance |
| P2 | [13. Consulter les revenus, opérations et réclamations](https://github.com/Gi554/amani-pro-apk/issues/13) | 11 et validation financière |
| P2 | [14. Organiser les groupes de parole](https://github.com/Gi554/amani-pro-apk/issues/14) | 5, 8 |
| P2 | [15. Cadrer les notes privées et les indicateurs d’activité](https://github.com/Gi554/amani-pro-apk/issues/15) | 7 et contrat serveur |
| P1 | [16. Valider la V1 sur Android avec Amani Patient](https://github.com/Gi554/amani-pro-apk/issues/16) | 1 à 12 |

## Périmètre vérifié en lecture seule

- L’inscription est distincte pour les professionnels et les référents. La connexion avec code de vérification est commune aux deux rôles.
- La liste des patients repose sur un lien actif et accepté. Ce lien ne vaut pas consentement au partage du carnet.
- Des routes existent pour les profils, justificatifs, créneaux, rendez-vous, alertes, synthèses partagées, résultats, messagerie, appels et suivi financier.
- L’existence de ces routes ne prouve ni leur disponibilité en préversion ni les droits de chaque rôle. Vérifier les réponses avec des comptes fictifs avant d’activer chaque fonction.
- Les notes professionnelles privées restent à cadrer. Le tarif de la messagerie d’un référent payant ne s’applique pas aux autres professionnels.

## Organisation

Lire les [règles de contribution](AGENTS.md) et la [recette croisée](docs/RECETTE.md). Codex prend en charge l’intégration, les services et les tests. Claude prend en charge les écrans, les composants et l’accessibilité. Les tickets décrivent les travaux prévus et ne constituent pas une liste de fonctionnalités déjà disponibles.

## Développement Android

La préversion permet de tester la connexion professionnelle, le code de vérification et le verrouillage Android avec un compte de test. L’interface de connexion est provisoire. Les dossiers et le tableau de bord restent à intégrer.

Utiliser Node.js 26 et npm. Depuis la racine du dépôt, lancer les commandes suivantes.

```sh
npm ci --ignore-scripts
npm run typecheck
npm test
npm run export:android
```

La dernière commande compile le JavaScript et les ressources dans `dist/`. Elle ne crée pas d’APK. Pour le développement interactif, utiliser `npm start`.

## Configuration Android

La préversion utilise `com.gi554.amani.pro.preview`. Le micro et la caméra sont déclarés pour les consultations et restent éteints à l’entrée dans l’appel.

`deployment.cjs` regroupe le profil public utilisé par Expo et l’application. La variable facultative `AMANI_PRO_ENV` permet de vérifier le profil attendu. Sans variable, le profil courant reste `preview`. Une demande explicite de production échoue tant que ce profil n’est pas disponible. Aucun secret ne doit entrer dans ce fichier ni dans le paquet Android.

Avant une publication, confirmer avec l’équipe technique l’origine HTTPS et son service WebSocket, le paquet Android et la signature. Prévoir une clé de session propre à la production, désactiver les retraits de test et vérifier les libellés sur les deux rôles. Valider les appels sur réseaux mobiles distincts et la configuration du relais TURN. Les dépôts de fichiers et les alertes restent désactivés en attendant leurs validations spécifiques.
