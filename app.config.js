const deployment = require('./deployment.cjs');

module.exports = ({config}) => {
  const requested = process.env.AMANI_PRO_ENV ?? deployment.name;
  if (requested !== deployment.name) {
    throw new Error('Profil Amani Pro indisponible. Seule la préversion est configurée.');
  }
  if (config.android?.package !== deployment.androidPackage || config.android?.allowBackup !== false) {
    throw new Error('Vérifier le paquet Android et la désactivation des sauvegardes.');
  }
  return config;
};
