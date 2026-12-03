# Project rules

- Read MOTION.md before changing UI motion. Its user-supplied rules override generic animation defaults.
- Keep the supplied Buddyfight logo and official card scans unchanged. Use flat white, black, logo-red, and restrained blue for UI surfaces; no interface gradients.
- Keep client and multiplayer rules synchronized with `npm run build`, then run `npm test` before publishing.
- Deck additions need verified retail quantities, flag/buddy separation, original scans, rule support, and tests. Update the Supabase deck constraints when enabling another online deck.
- Never send hidden deck order or opponent private cards to the browser.
