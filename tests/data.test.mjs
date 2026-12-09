import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkI18n } from '../scripts/check-i18n.mjs';
import { checkData } from '../scripts/check-data.mjs';

test('UI translations are complete in EN, DE, RU, TR', () => assert.deepEqual(checkI18n(), []));
test('city data is valid and fully translated', () => assert.deepEqual(checkData(), []));
