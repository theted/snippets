// Layout is not checked: the code base follows .prettierrc by hand rather than airbnb's line
// breaking, and TypeScript already reports undefined names and unresolved imports.
const layoutRules = [
  'comma-spacing', // `<T,>` in .tsx needs no space
  'func-call-spacing',
  'function-paren-newline',
  'implicit-arrow-linebreak',
  'indent',
  'key-spacing',
  'max-len',
  'newline-per-chained-call',
  'no-confusing-arrow',
  'no-multi-spaces',
  'no-spaced-func',
  'object-curly-newline',
  'object-property-newline',
  'operator-linebreak',
  'space-before-function-paren',
  'react/jsx-one-expression-per-line',
];

// airbnb preferences that this code does not share.
const preferenceRules = [
  'import/prefer-default-export',
  'no-await-in-loop', // migrations and tests run in order on purpose
  'no-nested-ternary',
  'react/jsx-props-no-spreading',
  'react/require-default-props', // optional props are typed with `?`
];

const off = (rules) => Object.fromEntries(rules.map((rule) => [rule, 'off']));

const testFiles = [
  '**/*.test.ts',
  '**/*.test.tsx',
  'e2e/**',
  'src/setupTests.tsx',
  'src/test/**',
];

module.exports = {
  root: true,
  ignorePatterns: ['dist', 'server-dist', 'playwright-report', 'test-results'],
  env: {
    browser: true,
    es2022: true,
  },
  extends: [
    'airbnb',
    'airbnb/hooks',
    'plugin:react/jsx-runtime',
  ],
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
  rules: {
    ...off(layoutRules),
    ...off(preferenceRules),
    'react/jsx-filename-extension': ['error', { extensions: ['.jsx', '.tsx'] }],
    'react/prop-types': 'off',
    'react/function-component-definition': ['error', {
      namedComponents: 'arrow-function',
      unnamedComponents: 'arrow-function',
    }],
    // Runs of one-line members stay together.
    'lines-between-class-members': ['error', 'always', { exceptAfterSingleLine: true }],
    // A label names its control with htmlFor; airbnb also wants the control nested in it.
    'jsx-a11y/label-has-associated-control': ['error', {
      controlComponents: ['CodeEditor', 'GlassInput', 'GlassSelect', 'GlassTextarea', 'TagField'],
      assert: 'htmlFor',
    }],
    // `void promise` is how a promise is deliberately not awaited.
    'no-void': ['error', { allowAsStatement: true }],
    // Setting a property of an event or a DOM node is not reassigning the parameter.
    'no-param-reassign': ['error', { props: false }],
    // airbnb's list without ForOfStatement: every supported target has native iterators.
    'no-restricted-syntax': ['error', 'ForInStatement', 'LabeledStatement', 'WithStatement'],
    'import/extensions': ['error', 'ignorePackages', {
      js: 'never', jsx: 'never', ts: 'never', tsx: 'never',
    }],
    'import/no-extraneous-dependencies': ['error', {
      devDependencies: [...testFiles, '*.config.js', '*.config.ts', '.eslintrc.js'],
    }],
  },
  settings: {
    react: { version: 'detect' },
    'import/resolver': {
      node: { extensions: ['.js', '.jsx', '.ts', '.tsx'] },
    },
  },
  overrides: [
    {
      files: ['*.ts', '*.tsx'],
      parser: '@typescript-eslint/parser',
      parserOptions: {
        project: './tsconfig.eslint.json',
        tsconfigRootDir: __dirname,
      },
      plugins: ['@typescript-eslint'],
      extends: ['plugin:@typescript-eslint/recommended'],
      rules: {
        'no-undef': 'off',
        'import/no-unresolved': 'off',
        'no-use-before-define': 'off',
        '@typescript-eslint/no-use-before-define': 'error',
        'no-shadow': 'off',
        '@typescript-eslint/no-shadow': 'error',
        // `const { cursor, ...filter } = options` is how a property is left out, and a leading
        // underscore marks a name that is there only for its position.
        '@typescript-eslint/no-unused-vars': ['error', {
          ignoreRestSiblings: true, argsIgnorePattern: '^_', varsIgnorePattern: '^_',
        }],
        'no-useless-constructor': 'off',
        '@typescript-eslint/no-useless-constructor': 'error',
        'no-empty-function': 'off',
        // As airbnb has it for JavaScript: no-op defaults and stubs are fine.
        '@typescript-eslint/no-empty-function': ['error', {
          allow: ['arrowFunctions', 'functions', 'methods', 'asyncMethods'],
        }],
        // Promises that nothing waits for, or that are passed where nothing will.
        '@typescript-eslint/no-floating-promises': 'error',
        '@typescript-eslint/no-misused-promises': 'error',
        '@typescript-eslint/await-thenable': 'error',
      },
    },
    {
      files: ['*.mjs'],
      env: { node: true },
      rules: { 'import/extensions': 'off' },
    },
    {
      files: ['server/**', 'scripts/**'],
      env: { node: true },
      rules: { 'no-console': 'off' },
    },
    {
      // Stand-ins for browser classes, and for the components around the one under test.
      files: testFiles,
      rules: {
        'class-methods-use-this': 'off',
        'max-classes-per-file': 'off',
        'react/button-has-type': 'off',
      },
    },
  ],
};
