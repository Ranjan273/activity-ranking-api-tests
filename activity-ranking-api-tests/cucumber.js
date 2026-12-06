module.exports = {
  default: {
    requireModule: ['ts-node/register'],
    require: ['src/support/*.ts', 'src/steps/*.ts'],
    format: ['progress', 'html:reports/cucumber.html', 'json:reports/cucumber.json'],
    worldParameters: {
      useMockOpenMeteo: true,
      baseUrl: 'http://localhost:3000'
    }
  }
};