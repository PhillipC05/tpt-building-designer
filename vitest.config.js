import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        include: ['tests/**/*.test.js'],
        // Run each test file in its own child process. The default pool failed with
        // "reading 'config'" when files ran in parallel; this pool has passed every run.
        pool: 'forks',
    },
});
