import { defineConfig, devices } from '@playwright/test';

/** Set to test an already running instance, e.g. the docker image in ci. */
const externalBaseUrl = process.env['E2E_BASE_URL'];
const port = 3123;
const baseURL = externalBaseUrl ?? `http://127.0.0.1:${port}`;
const isCI = process.env['CI'] != null;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: 2,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    viewport: { width: 1440, height: 900 },
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        launchOptions: {
          /** Allows using a system browser, when playwright does not provide one for the platform. */
          executablePath: process.env['E2E_CHROMIUM_PATH'],
          /** Software rendering, because maps need webgl. */
          args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
        },
      },
    },
  ],
  webServer:
    externalBaseUrl != null
      ? undefined
      : {
          /** Same layout as in the `Dockerfile`. */
          command:
            'cp -r public .next/standalone/ && cp -r .next/static .next/standalone/.next/ && node .next/standalone/server.js',
          env: { PORT: String(port), HOSTNAME: '127.0.0.1' },
          url: `${baseURL}/api/health`,
          reuseExistingServer: false,
        },
});
