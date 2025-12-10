// @ts-check
import { themes as prismThemes } from "prism-react-renderer";

/** @type {import("@docusaurus/types").Config} */
const config = {
  title: "Physical AI & Humanoid Robotics — Embodied Intelligence",
  tagline: "A comprehensive guide to robotics, AI, and embodied intelligence",
  favicon: "img/favicon.ico",

  // Set the production url of your site here
  url: "https://your-username.github.io",
  // Set the /<baseUrl>/ pathname under which your site is served
  // For GitHub pages deployment, it is often "/<projectName>/"
  baseUrl: "/physical-ai-humanoid-robotics-book/",

  // GitHub pages deployment config.
  organizationName: "your-organization", // Usually your GitHub org/user name.
  projectName: "physical-ai-humanoid-robotics-book", // Usually your repo name.

  onBrokenLinks: "throw",
  onBrokenMarkdownLinks: "warn",

  // Even if you don"t use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: "en",
    locales: ["en"],
  },

  presets: [
    [
      "classic",
      /** @type {import("@docusaurus/preset-classic").Options} */
      ({
        docs: {
          sidebarPath: "./sidebars.js",
          // Please change this to your repo.
          // Remove this to remove the "edit this page" links.
          editUrl:
            "https://github.com/your-username/physical-ai-humanoid-robotics-book/tree/main/",
        },
        blog: false, // Disable blog if not needed
        theme: {
          customCss: "./src/css/custom.css",
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import("@docusaurus/preset-classic").ThemeConfig} */
    ({
      // Replace with your project"s social card
      image: "img/docusaurus-social-card.jpg",
      navbar: {
        title: "Physical AI & Humanoid Robotics",
        logo: {
          alt: "Physical AI Logo",
          src: "img/logo.svg",
        },
        items: [
          {
            type: "docSidebar",
            sidebarId: "tutorialSidebar",
            position: "left",
            label: "Book",
          },
          {
            href: "https://github.com/your-username/physical-ai-humanoid-robotics-book",
            label: "GitHub",
            position: "right",
          },
        ],
      },
      footer: {
        style: "dark",
        links: [
          {
            title: "Docs",
            items: [
              {
                label: "Book",
                to: "/docs/module-1/intro",
              },
            ],
          },
          {
            title: "Community",
            items: [
              {
                label: "Stack Overflow",
                href: "https://stackoverflow.com/questions/tagged/docusaurus",
              },
              {
                label: "Discord",
                href: "https://discordapp.com/invite/docusaurus",
              },
            ],
          },
          {
            title: "More",
            items: [
              {
                label: "GitHub",
                href: "https://github.com/your-username/physical-ai-humanoid-robotics-book",
              },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} Physical AI & Humanoid Robotics Book. Built with Docusaurus.`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
      },
    }),
};

export default config;

