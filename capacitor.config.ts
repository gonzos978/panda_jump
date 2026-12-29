import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.coffeebreak.pandajump',
  appName: 'Panda Jump',
  webDir: 'dist-ios',
  backgroundColor: '#6fc3e8',
  ios: { contentInset: 'never', scrollEnabled: false },
}

export default config
