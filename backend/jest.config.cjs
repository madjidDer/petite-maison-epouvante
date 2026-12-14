module.exports = {
  coverageProvider: "v8",
  collectCoverageFrom: ["dist/**/*.js", "!dist/main.js"],
  coverageThreshold: { global: { branches: 80 } },
};
