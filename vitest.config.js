import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        include: ['tests/**/*.test.js'],
        // Run each test file in its own child process. The default pool failed with
        // "reading 'config'" when files ran in parallel; this pool has passed every run.
        pool: 'forks',
        // Only enforced by `npm run test:coverage`. Set a few points under the measured figures
        // (39% lines, 38% statements, 34% functions, 37% branches) so small changes do not trip it.
        coverage: {
            provider: 'v8',
            include: ['src/**/*.js'],
            reporter: ['text-summary', 'text'],
            thresholds: { lines: 35, statements: 35, functions: 30, branches: 33 },
        },
    },
});
