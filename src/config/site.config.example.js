/**
 * Example Site Configuration Template
 * Copy values into `src/config/site.config.js` to personalize your own gateway.
 */
export const siteConfig = {
  meta: {
    lang: 'en',
    title: 'YourName',
    description: 'Minimalist Three.js personal gateway.',
    themeColor: '#06070A',
  },

  brand: {
    title: 'YourName',
    motto: 'Build quietly, think deeply.',
  },

  portals: [
    {
      id: 'github',
      type: 'link',
      label: 'GitHub',
      sub: '@yourhandle',
      href: 'https://github.com/yourhandle',
      palette: [0.36, 0.52, 0.84],
    },
    {
      id: 'blog',
      type: 'link',
      label: 'Blog',
      sub: 'Journal',
      href: 'https://blog.example.com/',
      palette: [0.38, 0.74, 0.68],
    },
    {
      id: 'contact',
      type: 'contact',
      label: 'Contact',
      sub: 'Email',
      palette: [0.80, 0.60, 0.44],
    },
  ],

  contact: {
    kicker: 'EMAIL',
    email: 'hello@example.com',
    copyLabel: 'Copy',
    copiedLabel: 'Copied ✓',
    mailtoLabel: 'Send Mail ↗',
  },

  footer: {
    copyright: '© 2026 YourName',
    links: [],
  },

  features: {
    customCursor: true,
    disableContextMenu: false,
    disableDevtoolsShortcuts: false,
    disableLinkDrag: true,
    unregisterLegacyServiceWorker: false,
  },

  scene: {
    introDuration: 1.5,
    ribPitchPx: 23,
    starCountDesktop: 240,
    starCountMobile: 160,
  },
};
