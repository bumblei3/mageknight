
import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
    test: {
        environment: 'jsdom',
        globals: true,
        setupFiles: ['./tests/setup.js'],
        include: ['tests/**/*.{test,spec}.{js,ts}'],
        exclude: ['node_modules', 'dist', 'tests/e2e/**/*'],
        coverage: {
            provider: 'v8',
            include: ['js/**/*.{js,ts}'],
            exclude: ['js/event-bus-types.ts'],
            reporter: ['text', 'json', 'html'],
            reportsDirectory: './coverage',
            clean: true,
            // A little below the real values (December 2026): a drop fails the run.
            thresholds: {
                statements: 84,
                branches: 71,
                functions: 80,
                lines: 86,
            },
        },
    },
    resolve: {
        alias: {
            '/@': resolve(__dirname, './js'),
        },
    },
});
