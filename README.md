# TRIPPYGRAM Beta

TRIPPYGRAM is a mobile-first customization fork of [Telegram Web K](https://github.com/morethanwords/tweb). The project keeps the upstream messaging client and adds a customizable glass-style interface.

## Current development

- Glass-style surfaces and appearance controls (accent, optional background/text colours, transparency, blur, corner radius, shadows and interface scale).
- Configurable mobile navigation with tab visibility, ordering and icon sizing.
- Mobile bottom navigation for Chats, Contacts, Calls (when supported) and Profile/Settings.
- Local settings profiles with save, apply, delete, import and export for appearance, mobile navigation and animation preferences (imported asset files remain local and are not embedded).
- A validated local resource library for sound files, PNG/WebP icons and font files, stored in IndexedDB; imported fonts can be applied, sounds/icons previewed, and imported icons assigned to mobile navigation tabs.
- Progressive Web App metadata inherited from Telegram Web K; iPhone installation is intended through Safari's **Add to Home Screen**.

This repository currently represents the **Beta development build**, not a published or device-verified release. The upstream Telegram Web K sign-in and messaging client are retained, but a successful build alone does not confirm that login works on a hosted domain. Before inviting testers, configure the app credentials, publish the site over HTTPS, and verify sign-in and basic messaging on iPhone. Some iOS browser/PWA capabilities, including background notifications and custom notification sounds, are limited by the platform.

## Development

Requirements: Node.js and pnpm.

```bash
pnpm install
pnpm start
```

For a production build:

```bash
pnpm run build
```

The generated production files are served from the project's public output as described by the upstream build scripts.

## Deployment prerequisites

A hosted build needs Telegram API credentials: `VITE_API_ID` and `VITE_API_HASH`. The app owner must obtain/authorize these credentials and add them as Vercel environment variables for **Production**, **Preview**, and **Development** as needed. Never commit credentials or paste them into issues or chat. Without valid values, the site may build but Telegram authorization will not work. Push notification support may also need a `VITE_PUSH_SERVER_KEY`.

## Upstream and licensing

TRIPPYGRAM is based on Telegram Web K and retains its upstream architecture. Upstream project: [morethanwords/tweb](https://github.com/morethanwords/tweb).

The source is distributed under **GNU General Public License v3.0**. See [LICENSE](./LICENSE) for the full license text. Changes and redistributions must comply with the GPL-3.0 terms and preserve applicable notices.
