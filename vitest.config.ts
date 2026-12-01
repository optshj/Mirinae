import { resolve } from 'path';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        globals: true,
        environment: 'jsdom',
        setupFiles: './src/renderer/setupTests.ts',
        exclude: [...configDefaults.exclude, 'e2e/**'] // Playwright 테스트는 vitest가 아니라 Playwright로 돌린다
    },
    resolve: {
        alias: {
            '@': resolve('src/renderer')
        }
    }
});
