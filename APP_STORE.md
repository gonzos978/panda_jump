# Panda Jump on the App Store

The iOS app wraps the web game with Capacitor 8. It is offline: no Firebase, ads,
nicknames or online leaderboard. Saves are kept in native storage.

## Build

- `npm run build:ios` builds the game and copies it into the Xcode project. Run it after every code change.
- `npm run open:ios` opens the project in Xcode.
- Command-line builds can avoid the keychain password popup with `-packageAuthorizationProvider netrc`.

## Before the first upload

1. Join the Apple Developer Program (paid yearly membership): https://developer.apple.com/programs/
2. Choose the final bundle ID. It is now `com.coffeebreak.pandajump`, and it cannot change once a build is uploaded. It is set in `capacitor.config.ts` and in Xcode.
3. Check that "Panda Jump" is available as an App Store name. Names must be unique.
4. Confirm the art, music, sounds and Spine runtime are licensed for commercial release.
5. Publish a privacy policy and a support page. Both URLs are required.

## Upload

1. Xcode > Settings > Accounts: sign in with your Apple Account.
2. App target > Signing & Capabilities: turn on automatic signing and choose your team.
3. App Store Connect > Apps > New App: iOS, your bundle ID, and an SKU such as `pandajump-ios`.
4. Xcode: choose "Any iOS Device", then Product > Archive > Distribute App > App Store Connect.
5. Test on a real iPhone with TestFlight, especially sound, speed and touch steering.
6. Fill in the listing, attach the build and submit for review.

Increase the build number in Xcode for every new upload.

## Draft listing

- Name: Panda Jump: Storm Climb ("Panda Jump" was taken)
- Subtitle: Climb, bounce, beat the storm
- Category: Games (Action, Casual)
- Keywords: `red panda,climb,endless,arcade,bounce,casual,tower,offline,combo,platformer`
- Privacy label: Data Not Collected
- Encryption: already answered in Info.plist (none beyond exempt)
- Screenshots: `store/screenshots` (6.3-inch is the required size, 6.9-inch is optional)

Description:

> Help a brave little red panda climb above the clouds! Hold and drag to steer
> while your panda bounces from platform to platform. Keep moving, because a
> dark storm is rising from below.
>
> - Skip floors to build combos of up to x5
> - Dodge bats, spikes and crumbling platforms
> - Grab rockets, shields, magnets, wings and parachutes
> - Spend coins on upgrades
> - Unlock achievements and new jump effects
> - Play offline, with no ads

## Privacy and support pages

- Support URL: https://gonzos978.github.io/panda_jump/
- Privacy Policy URL: https://gonzos978.github.io/panda_jump/privacy.html
- Contact: info@coffeebreak-interactive.com

Source is in `store/site`; the live copy is the `gh-pages` branch.
