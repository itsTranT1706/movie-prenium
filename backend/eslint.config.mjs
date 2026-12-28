// @ts-check
import eslint from '@eslint/js';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const SDKS = ['@prisma/*', '@upstash/*', '@aws-sdk/*', '@qdrant/*', 'firebase-admin', 'firebase-admin/*', 'socket.io', 'axios', 'express'];
const INFRASTRUCTURE = ['**/infrastructure', '**/infrastructure/**'];
const noImports = (message, group) => ({ 'no-restricted-imports': ['error', { patterns: [{ group, message }] }] });

export default tseslint.config(
  { ignores: ['eslint.config.mjs', 'jest.config.js', 'dist'] },
  eslint.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  eslintPluginPrettierRecommended,
  {
    languageOptions: {
      globals: { ...globals.node, ...globals.jest },
      sourceType: 'commonjs',
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      'no-console': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ['src/**/domain/**/*.ts', 'src/shared/ports/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: noImports('The domain layer knows no other layer, framework or SDK.', [
      ...SDKS,
      ...INFRASTRUCTURE,
      '**/application',
      '**/application/**',
      '@nestjs/*',
    ]),
  },
  {
    files: ['src/**/application/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: noImports('The application layer reaches the outside through ports.', [...SDKS, ...INFRASTRUCTURE]),
  },
  {
    // Test doubles stand in for whole classes with a few methods; typing them in full would hide what a test is about.
    files: ['**/*.spec.ts', 'test/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/unbound-method': 'off',
    },
  },
);
