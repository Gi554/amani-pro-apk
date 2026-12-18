/** État du réseau, tel que l'appelant le constate. */
export type LinkState = 'offline' | 'reconnecting' | 'back';

export const linkText: Record<LinkState, { title: string; message: string }> = {
  offline: {
    title: 'Hors connexion',
    message: 'Ce qui est affiché date de la dernière lecture. Rien ne part pour l’instant.',
  },
  reconnecting: {
    title: 'Reconnexion en cours',
    message: 'Vos saisies restent ici.',
  },
  back: {
    title: 'Connexion revenue',
    message: 'Actualisez pour voir les dernières informations.',
  },
};

/** Ce qui a pu partir sans réponse. Chacun a sa propre façon d'être vérifié. */
export type SentKind = 'message' | 'payment' | 'withdrawal' | 'claim' | 'change';

export const sentText: Record<SentKind, { title: string; message: string; check: string }> = {
  message: {
    title: 'Envoi non confirmé',
    message:
      'Votre message est peut-être parti. Regardez la conversation avant de l’envoyer de nouveau.',
    check: 'Vérifier la conversation',
  },
  payment: {
    title: 'Paiement non confirmé',
    message:
      'Le paiement est peut-être enregistré. Ne payez pas une seconde fois avant d’avoir vérifié.',
    check: 'Vérifier mes paiements',
  },
  withdrawal: {
    title: 'Demande non confirmée',
    message:
      'Votre demande de retrait est peut-être enregistrée. Regardez vos retraits avant d’en faire une autre.',
    check: 'Vérifier mes retraits',
  },
  claim: {
    title: 'Réclamation non confirmée',
    message:
      'Votre réclamation est peut-être enregistrée. Regardez vos réclamations avant d’en envoyer une autre.',
    check: 'Vérifier mes réclamations',
  },
  change: {
    title: 'Modification non confirmée',
    message: 'La modification est peut-être enregistrée. Relisez avant de recommencer.',
    check: 'Relire',
  },
};
