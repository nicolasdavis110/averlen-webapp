import { createAppleSignIn } from './apple.js?v=860758f542';

// Pinned to the version already used by Averlen's account-action website.
export async function createFirebaseAdapter(config, appleConfig = null) {
  const [{ initializeApp }, sdk] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/12.2.1/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/12.2.1/firebase-auth.js'),
  ]);
  return adaptFirebase(sdk, sdk.getAuth(initializeApp(config)), appleConfig && createAppleSignIn(appleConfig));
}
// direct is Apple's own sign-in; without it, Firebase's helper window is used.
export async function adaptFirebase(sdk, auth, direct = null) {
  await sdk.setPersistence(auth, sdk.browserLocalPersistence);
  const apple = () => { const provider = new sdk.OAuthProvider('apple.com'); provider.addScope('email'); provider.addScope('name'); return provider; };
  const appleCredential = async () => new sdk.OAuthProvider('apple.com').credential(await direct.signIn());
  const isPassword = user => Boolean(user?.providerData.some(provider => provider.providerId === 'password'));
  return {
    currentUser: () => auth.currentUser,
    subscribe: callback => sdk.onAuthStateChanged(auth, user => { if (!user) direct?.prepare(); callback(user); }),
    token: (user, fresh) => sdk.getIdToken(user, fresh),
    signIn: (email, password) => sdk.signInWithEmailAndPassword(auth, email, password),
    signInApple: async () => direct ? sdk.signInWithCredential(auth, await appleCredential()) : sdk.signInWithPopup(auth, apple()),
    signOut: () => sdk.signOut(auth),
    // Asked when a confirm-it's-you dialog opens, so get Apple ready for its button.
    provider: user => { if (isPassword(user)) return 'password'; if (user) direct?.prepare(); return 'apple.com'; },
    reauthenticate: async (user, password) => isPassword(user)
      ? sdk.reauthenticateWithCredential(user, sdk.EmailAuthProvider.credential(user.email, password))
      : direct ? sdk.reauthenticateWithCredential(user, await appleCredential())
      : sdk.reauthenticateWithPopup(user, apple()),
  };
}
