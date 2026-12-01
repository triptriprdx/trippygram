# TRIPPYGRAM

TRIPPYGRAM is a mobile-first customization fork of [Telegram Web K](https://github.com/morethanwords/tweb). The project keeps the upstream messaging client and adds a customizable glass-style interface.

## Current development

- Glass-style surfaces and appearance controls (accent, optional background/text colours, transparency, blur, corner radius, shadows and interface scale).
- Configurable mobile navigation with tab visibility, ordering and icon sizing.
- Mobile bottom navigation for Chats, Contacts, Calls (when supported) and Profile/Settings.
- Local appearance profiles with save, apply, delete, import and export.
- A validated local resource library for sound files, PNG/WebP icons and font files, stored in IndexedDB; imported fonts can be applied and sounds/icons previewed.
- Progressive Web App metadata inherited from Telegram Web K; iPhone installation is intended through Safari's **Add to Home Screen**.

This is an active work in progress. A successful typecheck does not mean every screen has been visually tested on iPhone. Some iOS browser/PWA capabilities, including background notifications and custom notification sounds, are limited by the platform.

## Development

Requirements: Node.js and pnpm.

```bash
pnpm install
pnpm start
```

For a production build:

```bash
node build
```

The generated production files are served from the project's public output as described by the upstream build scripts.

## Deployment prerequisites

A hosted build needs Telegram's client credentials: `VITE_API_ID` and `VITE_API_HASH`. Use credentials belonging to the app owner and add them as Vercel environment variables; do not commit them to the repository. Push notification support may also need a `VITE_PUSH_SERVER_KEY`.

## Upstream and licensing

TRIPPYGRAM is based on Telegram Web K and retains its upstream architecture. Upstream project: [morethanwords/tweb](https://github.com/morethanwords/tweb).

The source is distributed under **GNU General Public License v3.0**. See [LICENSE](./LICENSE) for the full license text. Changes and redistributions must comply with the GPL-3.0 terms and preserve applicable notices.
