import base from '@mm/config/eslint';

export default [...base, { ignores: ['.wrangler/**', 'playwright-report/**', 'test-results/**'] }];
