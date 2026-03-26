import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nolimitzbots.client',
  appName: 'NolimitzBots',

  server: {
    url: 'https://nolimitz-client-5bv1v4fbx-limitz838-2833s-projects.vercel.app',
    cleartext: true,
    androidScheme: 'https'
  },

  android: {
    backgroundColor: '#0B0F1A'
  }
};

export default config;