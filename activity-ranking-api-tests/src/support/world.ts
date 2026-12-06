import { World, IWorldOptions } from '@cucumber/cucumber';
import { APIRequestContext, request } from '@playwright/test';

export interface WorldParameters {
  useMockOpenMeteo?: boolean;
  baseUrl?: string;
}

export interface LastResponse {
  status: number;
  body: any;
  headers?: Record<string, string>;
  durationMs?: number;
  url?: string;
}

export class CustomWorld extends World<WorldParameters> {
  api!: APIRequestContext;
  lastResponse: LastResponse | undefined;
  secondLastResponse: LastResponse | undefined;
  mockScenario: string | undefined;
  config: { baseUrl: string; useMockOpenMeteo: boolean };

  constructor(options: IWorldOptions<WorldParameters>) {
    super(options);

    const params = options.parameters || {};

    this.config = {
      baseUrl: params.baseUrl || 'http://localhost:3000',
      useMockOpenMeteo: params.useMockOpenMeteo ?? true,
    };

    this.mockScenario = undefined;
    this.secondLastResponse = undefined;
    this.lastResponse = undefined;
  }

  // THIS WAS MISSING - fixes hooks.ts:10 error
  async initApi() {
    if (!this.api) {
      this.api = await request.newContext({
        baseURL: this.config.baseUrl,
      });
    }
  }

  // THIS WAS MISSING - fixes hooks.ts:20,21 errors
  async disposeApi() {
    if (this.api) {
      await this.api.dispose();
      // @ts-ignore - allow re-init on next scenario
      this.api = undefined;
    }
  }
}