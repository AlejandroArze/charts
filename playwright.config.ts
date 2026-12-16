import { defineConfig } from '@playwright/test';

// E2E suite for Outliners Charts. Uses the Google Chrome already installed on the machine
// (channel "chrome"); set PW_CHANNEL=chromium to use Playwright's bundled Chromium instead
// (requires `npx playwright install chromium`). The dev server is reused if already running.
const PORT = 5173;
const channel = process.env.PW_CHANNEL === 'chromium' ? undefined : (process.env.PW_CHANNEL ?? 'chrome');

export default defineConfig({
    testDir: './tests',
    outputDir: './tests/.output',
    timeout: 150_000,
    expect: { timeout: 30_000 },
    fullyParallel: false,
    workers: 1,
    retries: 0,
    reporter: [['list'], ['json', { outputFile: 'tests/.output/results.json' }], ['html', { open: 'never', outputFolder: 'tests/.report' }]],
    use: {
        baseURL: `http://127.0.0.1:${PORT}`,
        channel,
        viewport: { width: 1600, height: 900 },
        permissions: ['clipboard-read', 'clipboard-write', 'notifications'],
        acceptDownloads: true,
        screenshot: 'only-on-failure',
        trace: 'retain-on-failure',
    },
    webServer: {
        command: 'npm run dev',
        url: `http://127.0.0.1:${PORT}`,
        reuseExistingServer: true,
        timeout: 120_000,
    },
});
