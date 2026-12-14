module.exports = {
  testEnvironment: 'node',
  collectCoverageFrom: ['dist/**/*.js'],
  coverageReporters: ['text', 'json-summary', 'html'],
  coverageThreshold: { global: { branches: 80 } },
};
