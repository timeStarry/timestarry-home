/**
 * Site Configuration — TimeStarry Personal Gateway
 *
 * Edit this file to customize brand identity, portal links, contact details,
 * legal footer, and interaction toggles without touching the Three.js scene.
 */
export const siteConfig = {
  meta: {
    lang: 'zh-CN',
    title: 'TimeStarry',
    description: 'TimeStarry — 博学笃志，切问近思。个人主页入口，通往 GitHub、光溯星河博客与 Bootly 网址导航。',
    themeColor: '#06070A',
  },

  brand: {
    title: 'TimeStarry',
    motto: '博学笃志，切问近思',
  },

  /**
   * Portal channels rendered beneath the curved horizon arc (recommended: 2–4 items).
   * - type: 'link' | 'contact'
   * - palette: normalized RGB [r, g, b] (0..1) tinting the fluted aurora column on focus
   */
  portals: [
    {
      id: 'github',
      type: 'link',
      label: 'GitHub',
      sub: '@timeStarry',
      href: 'https://github.com/timeStarry',
      palette: [0.36, 0.52, 0.84],
    },
    {
      id: 'blog',
      type: 'link',
      label: '博客',
      sub: '光溯星河',
      href: 'https://blog.tsio.top/',
      palette: [0.38, 0.74, 0.68],
    },
    {
      id: 'bootly',
      type: 'link',
      label: 'Bootly',
      sub: '网址导航',
      href: 'https://nav.tsio.top/',
      palette: [0.80, 0.60, 0.44],
    },
  ],

  contact: {
    kicker: 'EMAIL',
    email: 'timestarry@qq.com',
    copyLabel: '复制邮箱',
    copiedLabel: '已复制 ✓',
    mailtoLabel: '写邮件 ↗',
  },

  footer: {
    copyright: '© 2026 TimeStarry',
    links: [
      {
        label: '蜀ICP备2023002327号-2',
        href: 'https://beian.miit.gov.cn/',
      },
      {
        label: '川公网安备51150402000116号',
        href: 'https://beian.mps.gov.cn/#/query/webSearch?code=51150402000116',
      },
    ],
  },

  features: {
    customCursor: true,
    disableContextMenu: true,
    disableDevtoolsShortcuts: true,
    disableLinkDrag: true,
    unregisterLegacyServiceWorker: true,
  },

  scene: {
    introDuration: 1.5,
    ribPitchPx: 23,
    starCountDesktop: 240,
    starCountMobile: 160,
  },
};
