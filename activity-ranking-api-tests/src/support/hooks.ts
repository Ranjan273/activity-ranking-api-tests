import { Before, After, setWorldConstructor } from '@cucumber/cucumber';
import { CustomWorld } from './world';

setWorldConstructor(CustomWorld);

Before(async function (this: CustomWorld) {
  // Use ?. and default value - never crash if parameters missing
 const useMock = this.config.useMockOpenMeteo;

  await this.initApi();

  if (useMock) {
    // start your mock here if you have one
    // e.g. await startMockOpenMeteo();
  }
});

After(async function (this: CustomWorld) {
  // Check function exists before calling - fixes 2nd error
  if (typeof this.disposeApi === 'function') {
    await this.disposeApi();
  }
});