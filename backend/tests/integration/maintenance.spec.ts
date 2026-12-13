import request from 'supertest';
import { MaintenanceInventoryModel } from '../../src/models/MaintenanceInventory';
import { loadApp, ensureUsers, signToken } from '../helpers/app';

describe('Maintenance APIs', () => {
  it('initializes the anonymous balance once and records validated entries and exits', async () => {
    const app = await loadApp();
    const { admin, driver } = await ensureUsers();
    const adminToken = signToken(String(admin._id), 'admin');
    const driverToken = signToken(String(driver._id), 'motorista');

    const unauthenticated = await request(app).get('/maintenance');
    expect(unauthenticated.status).toBe(401);

    const forbidden = await request(app)
      .get('/maintenance')
      .set('Authorization', `Bearer ${driverToken}`);
    expect(forbidden.status).toBe(403);

    const initial = await request(app)
      .get('/maintenance')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(initial.status).toBe(200);
    expect(initial.body).toMatchObject({ total: 29, unidentifiedCount: 29, activeNumbers: [] });
    expect(initial.body.events).toHaveLength(1);
    expect(initial.body.events[0]).toMatchObject({ type: 'initial', quantity: 29, numbers: [] });

    const repeatedLoad = await request(app)
      .get('/maintenance')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(repeatedLoad.body.events).toHaveLength(1);

    const duplicateNumbers = await request(app)
      .post('/maintenance/movements')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ type: 'entrada', numbers: ['A-1', ' a-1 '] });
    expect(duplicateNumbers.status).toBe(400);

    const added = await request(app)
      .post('/maintenance/movements')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ type: 'entrada', numbers: ['A-1', 'A-2'] });
    expect(added.status).toBe(200);
    expect(added.body).toMatchObject({ total: 31, unidentifiedCount: 29, activeNumbers: ['A-1', 'A-2'] });
    expect(added.body.events[0]).toMatchObject({ type: 'entrada', quantity: 2, numbers: ['A-1', 'A-2'] });

    const repeatedEntry = await request(app)
      .post('/maintenance/movements')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ type: 'entrada', numbers: ['a-1'] });
    expect(repeatedEntry.status).toBe(409);

    const removed = await request(app)
      .post('/maintenance/movements')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ type: 'saida', numbers: ['A-1', 'LEGACY-1'] });
    expect(removed.status).toBe(200);
    expect(removed.body).toMatchObject({ total: 29, unidentifiedCount: 28, activeNumbers: ['A-2'] });
    expect(removed.body.events[0]).toMatchObject({ type: 'saida', quantity: 2, numbers: ['A-1', 'LEGACY-1'] });

    const repeatedExit = await request(app)
      .post('/maintenance/movements')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ type: 'saida', numbers: ['LEGACY-1'] });
    expect(repeatedExit.status).toBe(409);

    const tooMany = await request(app)
      .post('/maintenance/movements')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ type: 'saida', numbers: Array.from({ length: 29 }, (_, index) => `LEGACY-${index + 2}`) });
    expect(tooMany.status).toBe(400);
    expect((await MaintenanceInventoryModel.findOne({ key: 'main' }))?.unidentifiedCount).toBe(28);
  });

  it('requires every movement number and rejects unknown exits after the anonymous balance is exhausted', async () => {
    const app = await loadApp();
    const { admin } = await ensureUsers();
    const adminToken = signToken(String(admin._id), 'admin');

    const missingNumber = await request(app)
      .post('/maintenance/movements')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ type: 'entrada', numbers: [''] });
    expect(missingNumber.status).toBe(400);

    const inventory = await request(app)
      .get('/maintenance')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(inventory.status).toBe(200);
    await MaintenanceInventoryModel.updateOne({ key: 'main' }, { $set: { unidentifiedCount: 0 } });

    const unknownExit = await request(app)
      .post('/maintenance/movements')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ type: 'saida', numbers: ['UNKNOWN-1'] });
    expect(unknownExit.status).toBe(400);
  });
});
