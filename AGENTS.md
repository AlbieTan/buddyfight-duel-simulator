# Project rules

- Read MOTION.md before changing UI motion. Its user-supplied rules override generic animation defaults.
- Keep the supplied Buddyfight logo and official card scans unchanged. Use flat white, black, logo-red, and restrained blue for UI surfaces; no interface gradients.
- Keep client and multiplayer rules synchronized with `npm run build`, then run `npm test` before publishing.
- Deck additions need verified retail quantities, flag/buddy separation, original scans, rule support, and tests. Update the Supabase deck constraints when enabling another online deck.
- Never send hidden deck order or opponent private cards to the browser.

- Complete meaningful gameplay, feature, reliability or usability changes with brief, grouped CHANGELOG.md entries covering what changed, why (actual issues or feedback), and checks actually run. Keep pending changes under Unreleased and date them with the actual publication date when shipped. Record only actual work and verification; small cosmetic or housekeeping changes need no individual entry. Keep software history in CHANGELOG.md, card-set coverage in RELEASES.md and the existing coverage documents, and the README concise.
