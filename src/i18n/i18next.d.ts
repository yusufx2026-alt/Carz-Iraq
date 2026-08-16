import 'i18next';

import type common from './en/common';

/** Gives t('some.key') autocomplete + compile-time errors on typos/missing keys, keyed off the English resource. */
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      common: typeof common;
    };
  }
}
