// Public configuration only. This exact profile is shared by Expo and the JS bundle.
const deployment = Object.freeze({
  name: 'preview',
  androidPackage: 'com.gi554.amani.pro.preview',
  apiOrigin: 'https://api-test.amanibj.com',
  sessionKey: 'amani.pro.preview.session.v1',
  testOnly: true,
  testPayouts: true,
  uploads: false,
  distressAlerts: false,
});

module.exports = deployment;
