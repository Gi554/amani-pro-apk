# Recette croisée Amani Patient et Amani Pro

## Simulations locales sans serveur

Avec Node.js 26, ouvrir ce dépôt dans un dossier voisin de `amani-apk`. Les deux dossiers doivent contenir les versions à comparer. Depuis la racine d’Amani Pro, exécuter la commande suivante.

```sh
node scripts/check-patient-pro.mjs
```

Le script utilise les services des deux applications avec des données fictives. Il vérifie la visibilité des ressources, les accusés de lecture, la correspondance des participants en audio et vidéo, les événements de groupe et le retrait des partages du journal et des questionnaires. Une assertion en échec arrête le script. Aucune URL distante n’est appelée.

Ces simulations vérifient les échanges attendus par les clients. Elles ne valident ni les autorisations du serveur déployé ni les médias sur un réseau mobile.

## Essais sur appareils

Prévoir deux téléphones et des comptes de test indépendants. Utiliser des identités fictives. Répéter les vérifications avec un professionnel puis un référent lorsque son rôle le permet.

| Parcours | Action | Résultat à contrôler |
| --- | --- | --- |
| Authentification | Présenter un compte patient dans Pro, puis un compte Pro valide | Aucun dossier avant validation du rôle et du code. Vérifier aussi expiration, verrouillage et déconnexion. |
| Mise en relation | Envoyer une demande depuis Patient, l’accepter depuis Pro, retirer le lien | La personne apparaît puis disparaît des accès autorisés. |
| Agenda | Ouvrir un créneau, le réserver puis le déplacer | Les deux agendas convergent. Une ancienne confirmation de créneau est refusée. |
| Confidentialité | Partager un bilan fictif, le consulter puis retirer le partage | Le retrait est pris en compte au retour dans Pro. Aucune page privée du carnet ne doit apparaître. |
| Discussion | Échanger un texte, un vocal et un PDF fictif. Couper le réseau pendant l’envoi | Absence de renvoi automatique et d’accès au fichier depuis un autre compte. |
| Consultation | Joindre une séance puis recevoir un appel téléphonique | Écoute suspendue pendant l’interruption. Reprise volontaire si la séance est encore active. Micro et caméra coupés à la reprise. |
| Détresse | Simuler localement deux prises en charge concurrentes | Un seul accusé confirmé. Aucun contact réel, aucune notification externe. |
| Tarification | Comparer spécialiste, référent gratuit et référent payant | Contrôler le tarif proposé dans Patient et le profil Pro, sans transaction réelle. |
| Ressources | Préparer un podcast fictif. Ouvrir le sélecteur, déverrouiller, annuler puis recommencer avec un fichier. | Même titre après retour. Écouter puis enregistrer et rouvrir le brouillon. Aucune publication ni lecture automatique. |
| Ressources et comptes | Changer de compte pendant la sélection. Retirer ensuite l’accès au fichier. | Aucun transfert de saisie ou de fichier entre comptes. Le fichier inaccessible doit pouvoir être remplacé. |
| Permissions | Sur installation neuve, refuser le micro puis la caméra. Réessayer après autorisation. | Aucun accès à la galerie entière. Aucun accès caméra en audio. Vérifier l’arrêt des capteurs au verrouillage. |
| Session | Changer de compte pendant une requête puis recevoir sa réponse tardive | Les données du compte précédent ne sont jamais réaffichées. |

Consigner la version, le modèle, Android, le réseau et le résultat de chaque essai. Séparer les simulations des essais réels. Ces scénarios constituent le plan de recette et restent à exécuter.

## Simulation croisée des ressources et notifications

Avec les dépôts locaux `amani-apk` et `amani-pro-apk` côte à côte et Node 26, exécuter `node scripts/check-patient-pro.mjs` depuis le dépôt Pro. Le script lit les services Patient et Pro et utilise uniquement des réponses fictives en mémoire.

- Deux auteurs et un patient parcourent des contenus de statuts différents. Les listes professionnelles sont filtrées par auteur, même sur plusieurs pages. Le patient ne doit pouvoir consulter aucun brouillon, y compris par son identifiant.
- Avec Patient à partir de la PR #209, la simulation injecte aussi des réponses incorrectes pour les listes, le détail et les favoris. Elle échoue si Patient laisse passer un brouillon ou une archive, ou tente de modifier les favoris pour ce contenu.
- Deux destinataires reçoivent puis lisent des notifications distinctes. Aucun accusé de lecture ne doit modifier la boîte de l’autre compte.

Avant d’autoriser la diffusion, contrôler avec des fichiers fictifs sur le serveur de test que les routes de liste et de détail ainsi que le téléchargement direct du fichier refusent les brouillons d’un autre auteur. Une liste filtrée ne suffit pas à garantir la confidentialité du fichier.
