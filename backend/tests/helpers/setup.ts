import mongoose from 'mongoose';
import { Readable } from 'node:stream';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, vi } from 'vitest';
import { clearQueryCacheForTests } from '../../src/shared/queryCache';

let mongoServer: MongoMemoryServer;

vi.mock('web-push', () => ({
  default: {
    setVapidDetails: vi.fn(),
    sendNotification: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('../../src/utils/image', async () => {
  const actual = await vi.importActual<typeof import('../../src/utils/image')>('../../src/utils/image');
  return {
    ...actual,
    compressImage: vi.fn(async (buffer: Buffer, filename: string) => ({
      buffer,
      contentType: 'image/webp',
      filename: `${filename.replace(/\.[^.]+$/, '')}.webp`,
    })),
  };
});

vi.mock('../../src/gridfs', async () => {
  const actual = await vi.importActual<typeof import('../../src/gridfs')>('../../src/gridfs');
  const files = new Map<string, { buffer: Buffer; contentType: string }>();
  return {
    ...actual,
    uploadBufferToGridFS: vi.fn(async (buffer: Buffer, _filename?: string, contentType = 'application/octet-stream') => {
      const id = new mongoose.Types.ObjectId();
      files.set(id.toString(), { buffer, contentType });
      return id;
    }),
    getBucket: vi.fn(() => ({
      find: ({ _id }: { _id: mongoose.Types.ObjectId }) => ({
        toArray: async () => {
          const file = files.get(_id.toString());
          return file ? [{ _id, contentType: file.contentType, length: file.buffer.length }] : [];
        },
      }),
      openDownloadStream: (id: mongoose.Types.ObjectId, options?: { start?: number; end?: number }) => {
        const file = files.get(id.toString());
        if (!file) throw new Error('not-found-in-tests');
        const buffer = options ? file.buffer.subarray(options.start || 0, options.end) : file.buffer;
        return Readable.from([buffer]);
      },
      delete: vi.fn(async (id: mongoose.Types.ObjectId) => { files.delete(id.toString()); }),
    })),
  };
});

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongoServer.getUri();
  process.env.JWT_SECRET = 'test-secret';
  process.env.VAPID_PUBLIC_KEY = 'test-public';
  process.env.VAPID_PRIVATE_KEY = 'test-private';
});

beforeEach(async () => {
  clearQueryCacheForTests();
  if (mongoose.connection.readyState === 1) {
    const collections = mongoose.connection.collections;
    for (const key of Object.keys(collections)) {
      await collections[key].deleteMany({});
    }
  }
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  }
  if (mongoServer) {
    await mongoServer.stop();
  }
});
