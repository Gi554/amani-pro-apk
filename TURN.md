# Relais TURN pour les appels audio et vidéo

## Contrat proposé à confirmer avec le backend

Le client appelle `GET /api/calls/turn-credentials/{uuid}/` via le transport authentifié existant. Le serveur vérifie que le demandeur participe à cet appel en attente ou actif. Il génère des identifiants temporaires pour ce participant. Réponse attendue en HTTP 200 avec `Cache-Control: no-store`.

```json
{
  "call_id": "00000000-0000-4000-8000-000000000001",
  "ttl_seconds": 3600,
  "urls": [
    "turn:relay.invalid:3478?transport=udp",
    "turn:relay.invalid:3478?transport=tcp",
    "turns:relay.invalid:443?transport=tcp"
  ],
  "username": "demo",
  "credential": "example"
}
```

Ces valeurs sont fictives. Le serveur conserve seul le secret de signature. Exclure les réponses des journaux et des caches. Les URL utilisent des noms DNS en minuscules ou IPv4, avec port explicite, de 1 à 8 URL par réponse. La durée de validité restante est un entier de 120 à 86 400 secondes. Prévoir une durée couvrant la séance complète avec marge.

## Activation en préversion

1. Déployer et vérifier la route pour les deux rôles, y compris avant le décroché. Les réponses 401, 403, 404 et 410 arrêtent la connexion. Une route absente renvoyant 404 empêcherait donc les appels si l’option était activée.
2. Définir `EXPO_PUBLIC_AMANI_TURN=1` au moment de préparer le bundle Expo des deux applications. Cette variable publique ne contient aucun secret. Par défaut, seul STUN est configuré et aucune requête TURN ne part.
3. Vérifier sur deux appareils avec des comptes fictifs, en Wi-Fi et réseau mobile puis sur un réseau bloquant les chemins directs. Confirmer un candidat sélectionné de type `relay` par les statistiques WebRTC ou les compteurs du relais. Tester audio et vidéo dans les deux sens, pause, reprise, appel long et révocation. Vérifier aussi le fonctionnement en TCP/TLS si UDP est bloqué.
4. Pour désactiver, retirer la variable et reconstruire le bundle.

## Comportement et limites

Le client propose TURN en complément de STUN avant la négociation. WebRTC choisit le chemin. Une indisponibilité temporaire, une réponse invalide ou un délai dépassant 3,5 secondes laisse la configuration précédente en place. Nouvel essai au prochain contrôle après 30 secondes si l’appel existe encore. Le renouvellement intervient à partir de 80 % de la durée annoncée, lors du contrôle périodique de l’appel hors pause. Les requêtes en cours sont annulées à la mise en pause ou à la fermeture.

La mise à jour de la configuration ICE ne force pas une nouvelle négociation et ne garantit pas la migration d’une connexion existante vers un nouveau relais. En cas d’échec de la connexion initiale, relancer l’appel une fois le service disponible. Vérifier la continuité réelle sur appareil avant activation générale.
