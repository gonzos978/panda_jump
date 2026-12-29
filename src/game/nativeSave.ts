import { Preferences } from '@capacitor/preferences'
import { safeStorage } from './safeStorage'

const PREFIX = 'pandajump.'

// iOS may clear a web view's localStorage when the device runs low on space,
// so saves are mirrored to native storage and restored before the app renders.
export async function initializeNativeSave() {
  try {
    const { keys } = await Preferences.keys()
    const saved = await Promise.all(
      keys.filter((key) => key.startsWith(PREFIX)).map(async (key) => ({ key, ...(await Preferences.get({ key })) })),
    )
    for (const { key, value } of saved) if (value !== null) safeStorage.setItem(key, value)
  } catch (err) {
    console.error('Failed to restore native save', err)
  }
  safeStorage.onWrite((key, value) => {
    Preferences.set({ key, value }).catch((err) => console.error('Failed to write native save', err))
  })
}
