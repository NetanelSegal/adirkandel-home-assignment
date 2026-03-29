import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const hasDb =
  typeof process.env.DATABASE_URL === 'string' &&
  process.env.DATABASE_URL.length > 0;

describe.skipIf(!hasDb)('API integration', () => {
  const app = createApp();
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  let tokenA: string;
  let tokenB: string;
  let idA: string;
  let idB: string;
  let taskId: string;
  let commentId: string;
  let templateId: string;

  beforeAll(async () => {
    const resA = await request(app)
      .post('/api/auth/register')
      .send({
        email: `a${suffix}@test.local`,
        username: `user_a_${suffix}`,
        password: 'password123',
        name: 'User A',
      })
      .expect(201);

    idA = resA.body.user.id as string;
    tokenA = resA.body.token as string;

    const resB = await request(app)
      .post('/api/auth/register')
      .send({
        email: `b${suffix}@test.local`,
        username: `user_b_${suffix}`,
        password: 'password123',
        name: 'User B',
      })
      .expect(201);

    idB = resB.body.user.id as string;
    tokenB = resB.body.token as string;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('GET /health', async () => {
    const res = await request(app).get('/health').expect(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /api/tasks returns 401 without token', async () => {
    await request(app).get('/api/tasks').expect(401);
  });

  it('POST /api/auth/login with invalid email shape returns 422', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: 'x' })
      .expect(422);
    expect(res.body).toHaveProperty('details');
    expect(res.body.error).toBeDefined();
  });

  it('GET /api/auth/me returns current user', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(res.body.user.id).toBe(idA);
  });

  it('GET /api/users lists public user fields', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    const me = res.body.find((u: { id: string }) => u.id === idA);
    expect(me).toBeDefined();
    expect(me).not.toHaveProperty('password');
  });

  it('POST /api/tasks requires title', async () => {
    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({})
      .expect(422);
  });

  it('POST /api/tasks rejects invalid status with 422', async () => {
    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Bad enum', status: 'NOT_A_STATUS' })
      .expect(422);
  });

  it('POST /api/auth/register rejects duplicate email', async () => {
    const email = `dup-${suffix}@test.local`;
    await request(app)
      .post('/api/auth/register')
      .send({
        email,
        username: `dup1_${suffix}`,
        password: 'password123',
      })
      .expect(201);
    await request(app)
      .post('/api/auth/register')
      .send({
        email,
        username: `dup2_${suffix}`,
        password: 'password123',
      })
      .expect(400);
  });

  it('GET /api/activity returns 401 without token', async () => {
    await request(app).get('/api/activity').expect(401);
  });

  it('POST /api/tasks creates task with assignees', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: `Integration task ${suffix}`,
        description: 'test',
        status: 'TODO',
        priority: 'MEDIUM',
        assigneeIds: [idB],
      })
      .expect(201);

    taskId = res.body.id as string;
    expect(res.body.userId).toBe(idA);
    expect(res.body.assignments).toHaveLength(1);
    expect(res.body.assignments[0].userId).toBe(idB);
  });

  it('GET /api/activity includes task CREATED with safe user shape', async () => {
    const res = await request(app)
      .get('/api/activity')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(res.body.items).toBeDefined();
    const hit = res.body.items.find(
      (e: {
        entityType: string;
        action: string;
        entityId: string;
        user?: Record<string, unknown>;
      }) =>
        e.entityType === 'TASK' &&
        e.action === 'CREATED' &&
        e.entityId === taskId,
    );
    expect(hit).toBeDefined();
    expect(hit.user).not.toHaveProperty('password');
  });

  it('GET /api/activity lists ASSIGNMENT CREATED when task has assignees', async () => {
    const res = await request(app)
      .get('/api/activity')
      .query({ entityType: 'ASSIGNMENT' })
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(
      res.body.items.some(
        (e: { action: string; entityId: string; metadata?: { assigneeIds?: string[] } }) =>
          e.action === 'CREATED' &&
          e.entityId === taskId &&
          Array.isArray(e.metadata?.assigneeIds) &&
          e.metadata.assigneeIds.includes(idB),
      ),
    ).toBe(true);
  });

  it('GET /api/activity returns pagination envelope', async () => {
    const res = await request(app)
      .get('/api/activity')
      .query({ limit: '10', offset: '0' })
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(res.body).toMatchObject({
      items: expect.any(Array),
      total: expect.any(Number),
      limit: 10,
      offset: 0,
    });
  });

  it('GET /api/activity filters by actor userId', async () => {
    const res = await request(app)
      .get('/api/activity')
      .query({ userId: idA })
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(200);
    expect(
      res.body.items.every((e: { userId: string }) => e.userId === idA),
    ).toBe(true);
  });

  it('GET /api/activity returns 404 when taskId is not accessible to viewer', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        title: `Private to B ${suffix}`,
        status: 'TODO',
        priority: 'LOW',
      })
      .expect(201);
    const privateId = res.body.id as string;

    await request(app)
      .get('/api/activity')
      .query({ taskId: privateId })
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(404);
  });

  it('GET /api/tasks returns task for assignee', async () => {
    const res = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(200);
    const found = res.body.find((t: { id: string }) => t.id === taskId);
    expect(found).toBeDefined();
  });

  it('PUT /api/tasks forbids non-owner from changing assignees', async () => {
    await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ assigneeIds: [] })
      .expect(403);
  });

  it('PUT /api/tasks allows assignee to update fields', async () => {
    await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ status: 'IN_PROGRESS' })
      .expect(200);
  });

  it('GET /api/activity includes task UPDATED with status change', async () => {
    const res = await request(app)
      .get('/api/activity')
      .query({ entityType: 'TASK', taskId })
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    const upd = res.body.items.find(
      (e: { action: string; metadata?: { changes?: { field: string }[] } }) =>
        e.action === 'UPDATED',
    );
    expect(upd).toBeDefined();
    const statusChange = upd?.metadata?.changes?.find(
      (c: { field: string }) => c.field === 'status',
    );
    expect(statusChange).toMatchObject({
      field: 'status',
      from: 'TODO',
      to: 'IN_PROGRESS',
    });
  });

  it('GET /api/activity accepts from/to date filters', async () => {
    const from = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const res = await request(app)
      .get('/api/activity')
      .query({ taskId, from, limit: '100' })
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(
      res.body.items.some((e: { taskId: string | null }) => e.taskId === taskId),
    ).toBe(true);
  });

  it('POST /api/comments creates comment as assignee', async () => {
    const res = await request(app)
      .post('/api/comments')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ taskId, content: 'Hello from B' })
      .expect(201);

    commentId = res.body.id as string;
    expect(res.body.user).toBeDefined();
  });

  it('GET /api/comments lists by taskId', async () => {
    const res = await request(app)
      .get('/api/comments')
      .query({ taskId })
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(res.body.some((c: { id: string }) => c.id === commentId)).toBe(
      true,
    );
  });

  it('GET /api/activity lists COMMENT CREATED', async () => {
    const res = await request(app)
      .get('/api/activity')
      .query({ entityType: 'COMMENT' })
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(
      res.body.items.some(
        (e: { action: string; entityId: string }) =>
          e.action === 'CREATED' && e.entityId === commentId,
      ),
    ).toBe(true);
  });

  it('DELETE /api/comments allows comment author', async () => {
    await request(app)
      .delete(`/api/comments/${commentId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(204);
  });

  it('GET /api/activity lists COMMENT DELETED', async () => {
    const res = await request(app)
      .get('/api/activity')
      .query({ entityType: 'COMMENT' })
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(
      res.body.items.some(
        (e: { action: string; entityId: string }) =>
          e.action === 'DELETED' && e.entityId === commentId,
      ),
    ).toBe(true);
  });

  it('DELETE /api/comments allows task owner when not author', async () => {
    const res = await request(app)
      .post('/api/comments')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ taskId, content: 'Second comment' })
      .expect(201);
    const secondId = res.body.id as string;
    await request(app)
      .delete(`/api/comments/${secondId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(204);
  });

  it('GET /api/templates requires auth', async () => {
    await request(app).get('/api/templates').expect(401);
  });

  it('POST /api/templates rejects missing title with 422', async () => {
    await request(app)
      .post('/api/templates')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ description: 'no title' })
      .expect(422);
  });

  it('POST /api/templates rejects invalid priority with 422', async () => {
    await request(app)
      .post('/api/templates')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'x', priority: 'URGENT' })
      .expect(422);
  });

  it('POST /api/templates creates template', async () => {
    const res = await request(app)
      .post('/api/templates')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: `Template ${suffix}`,
        description: 'from integration test',
        category: 'CatA',
        status: 'TODO',
        priority: 'LOW',
      })
      .expect(201);
    templateId = res.body.id as string;
    expect(res.body.userId).toBe(idA);
  });

  it('PUT /api/templates allows owner to update', async () => {
    const res = await request(app)
      .put(`/api/templates/${templateId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: `Template ${suffix} updated`,
        category: 'CatB',
        status: 'IN_PROGRESS',
      })
      .expect(200);
    expect(res.body.title).toBe(`Template ${suffix} updated`);
    expect(res.body.category).toBe('CatB');
    expect(res.body.status).toBe('IN_PROGRESS');
  });

  it('GET /api/templates returns array and filters by category', async () => {
    const res = await request(app)
      .get('/api/templates')
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);

    const filtered = await request(app)
      .get('/api/templates')
      .query({ category: 'CatB' })
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(200);
    expect(filtered.body.map((t: { id: string }) => t.id)).toContain(templateId);
  });

  it('PUT /api/templates returns 404 for non-owner', async () => {
    await request(app)
      .put(`/api/templates/${templateId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'nope' })
      .expect(404);
  });

  it('POST /api/templates/:id/create-tasks rejects count above 50 with 422', async () => {
    await request(app)
      .post(`/api/templates/${templateId}/create-tasks`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ count: 51 })
      .expect(422);
  });

  it('POST /api/templates/:id/create-tasks returns 404 for unknown template', async () => {
    await request(app)
      .post('/api/templates/clxxxxxxxxxxxxxxxxxxxxxxxx/create-tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ count: 1 })
      .expect(404);
  });

  it('POST /api/templates/:id/create-tasks creates bulk tasks', async () => {
    const res = await request(app)
      .post(`/api/templates/${templateId}/create-tasks`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ count: 3, assigneeIds: [idB] })
      .expect(201);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(3);
    expect(res.body[0].title).toContain('Template');
    expect(
      res.body.every(
        (t: { assignments?: { userId: string }[] }) =>
          t.assignments?.length === 1 && t.assignments[0].userId === idB,
      ),
    ).toBe(true);
  });

  it('DELETE /api/templates allows owner', async () => {
    await request(app)
      .delete(`/api/templates/${templateId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(204);
    const listed = await request(app)
      .get('/api/templates')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(listed.body.map((t: { id: string }) => t.id)).not.toContain(
      templateId,
    );
  });

  it('PUT /api/tasks owner change logs ASSIGNMENT UPDATED', async () => {
    await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ assigneeIds: [] })
      .expect(200);

    const res = await request(app)
      .get('/api/activity')
      .query({ entityType: 'ASSIGNMENT', taskId })
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(
      res.body.items.some(
        (e: {
          action: string;
          metadata?: { from?: string[]; to?: string[] };
        }) =>
          e.action === 'UPDATED' &&
          Array.isArray(e.metadata?.from) &&
          e.metadata!.from.includes(idB) &&
          Array.isArray(e.metadata?.to) &&
          e.metadata!.to.length === 0,
      ),
    ).toBe(true);
  });

  it('DELETE /api/tasks', async () => {
    await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(204);
  });

  it('GET /api/activity includes TASK DELETED', async () => {
    const res = await request(app)
      .get('/api/activity')
      .query({ entityType: 'TASK' })
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(
      res.body.items.some(
        (e: { action: string; entityId: string }) =>
          e.action === 'DELETED' && e.entityId === taskId,
      ),
    ).toBe(true);
  });
});
