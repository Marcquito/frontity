const settings = {
  name: "mars-theme",
  state: {
    frontity: {
      url: "https://mars.frontity.org",
      title: "Test Frontity Blog",
      description: "Useful content for Frontity development",
    },
  },
  packages: [
    "@frontity/tiny-router",
    "@frontity/html2react",
    {
      name: "@frontity/mars-theme",
      state: {
        theme: {
          menu: [
            ["Home", "/"],
            ["Nature", "/category/nature/"],
            ["Travel", "/category/travel/"],
            ["Japan", "/tag/japan/"],
            ["About Us", "/about-us/"],
          ],
          featured: {
            showOnList: true,
            showOnPost: true,
          },
        },
      },
    },
    {
      name: "@frontity/wp-source",
      state: {
        source: {
          // Site origin. Frontity appends /wp-json. Override for LocalWP:
          // WORDPRESS_URL=http://localhost:10008 npx frontity dev
          url: process.env.WORDPRESS_URL || "https://test.frontity.org",
        },
      },
    },
  ],
};

export default settings;
