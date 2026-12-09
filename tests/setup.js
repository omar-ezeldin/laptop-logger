import { Blob as NodeBlob } from 'node:buffer';
import 'fake-indexeddb/auto';
import { beforeEach } from 'vitest';
import { resetDbConnectionCache } from '../src/db/storage.js';

globalThis.Blob = NodeBlob;

beforeEach(() => {
  resetDbConnectionCache();
});
