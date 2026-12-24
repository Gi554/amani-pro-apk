# Clé de signature d’Amani Pro

Android accepte une mise à jour seulement si elle est signée avec la même clé que l’application installée. Cette clé est propre à Amani Pro : ne pas la partager avec Amani Patient.

## Créer la clé, une seule fois

Le propriétaire lance cette commande sur son ordinateur, depuis le dépôt, avec Git, Node et la CLI GitHub connectée :

```sh
node scripts/create-signing-key.mjs
```

Elle crée le dossier `Documents/Amani-Pro-cle-signature`, hors du dépôt :

| Fichier | Contenu |
| --- | --- |
| `amani-pro.p12` | La clé, protégée par mot de passe |
| `mot-de-passe.txt` | Son mot de passe |
| `certificat.pem` | Le certificat public |

Elle envoie ensuite à GitHub les secrets `AMANI_PRO_KEYSTORE_BASE64` et `AMANI_PRO_KEYSTORE_PASSWORD`, puis la variable publique `AMANI_PRO_CERT_SHA256`. Rien de secret n’est affiché. Une clé existante n’est jamais remplacée. Si l’envoi échoue, relancer la commande.

**Copier ce dossier en lieu sûr, à deux endroits.** GitHub ne permet pas de relire un secret. Si la clé est perdue, il faudra désinstaller l’application pour installer une nouvelle version.

## Compilation

- Sans clé, la compilation s’arrête dès le début. Aucune clé jetable ne la remplace.
- La clé est écrite dans un fichier temporaire pendant la compilation, puis supprimée.
- Un APK signé avec un autre certificat que `AMANI_PRO_CERT_SHA256` est refusé.
- Ne jamais placer la clé, le mot de passe ou leur copie dans le dépôt, un message ou un ticket.
