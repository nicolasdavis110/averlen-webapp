// Firebase browser identifiers are public; never add server credentials here.
// Keep off until HTTPS, exact CORS origins, Firebase authorized domains, and
// provider configuration have been verified. This is a deployment readiness flag.
export const configuration = {
  enabled: true,
  appleEnabled: true,
  backendUrl: 'https://candor-plaid-server-production.up.railway.app',
  allowedOrigins: ['https://app.averlen.app'],
  // Question bar. The server decides who gets it (AI_QUESTIONS_ENABLED and the
  // AI_QUESTIONS_HOUSEHOLDS pilot list); households it isn't offered to see no
  // card. Set false to hide it here (a saved yes can still be turned off).
  questionsEnabled: true,
  // Apple's own web sign-in. Before this is published, app.averlen.app and this
  // return URL must be on the Services ID in Apple's developer site, or Apple
  // sign-in fails. Set to null to go back to Firebase's helper window.
  apple: { clientId: 'com.candor.app.signin', redirectURI: 'https://app.averlen.app/' },
  firebase: {
    apiKey: 'AIzaSyB3Y7v3VJ0IjQPKzhMItKb7dQ2SGyYJcuI',
    projectId: 'candor-85672',
    authDomain: 'auth.averlen.app',
  },
};
