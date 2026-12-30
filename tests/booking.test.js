import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helper.js';

test('đặt chồng giờ cùng phòng bị từ chối, lịch cũ còn nguyên', async (t) => {
  const app = await startApp(t);
  assert.equal((await app.book('2030-01-16', '09:00', '10:00')).status, 201);
  assert.equal((await app.book('2030-01-16', '09:30', '10:30')).status, 409);
  assert.equal((await app.list()).length, 1);
});

test('hai lịch liền kề được nhận', async (t) => {
  const app = await startApp(t);
  assert.equal((await app.book('2030-01-16', '09:00', '10:00')).status, 201);
  assert.equal((await app.book('2030-01-16', '10:00', '11:00')).status, 201);
});

test('đặt cùng khung giờ nhưng khác phòng vẫn được nhận', async (t) => {
  const app = await startApp(t);
  assert.equal((await app.book('2030-01-16', '09:00', '10:00', 'A')).status, 201);
  assert.equal((await app.book('2030-01-16', '09:00', '10:00', 'B')).status, 201);
  assert.equal((await app.list()).length, 2);
});

test('giờ kết thúc nhỏ hơn hoặc bằng giờ bắt đầu bị từ chối', async (t) => {
  const app = await startApp(t);
  const res1 = await app.book('2030-01-16', '10:00', '10:00');
  assert.equal(res1.status, 400);
  assert.ok(res1.body.error);

  const res2 = await app.book('2030-01-16', '11:00', '10:00');
  assert.equal(res2.status, 400);
  assert.ok(res2.body.error);

  assert.equal((await app.list()).length, 0);
});

test('đặt lịch trong quá khứ bị từ chối', async (t) => {
  const app = await startApp(t);
  const res1 = await app.book('2030-01-14', '09:00', '10:00');
  assert.equal(res1.status, 400);
  assert.ok(res1.body.error);

  const res2 = await app.book('2030-01-15', '09:30', '10:30');
  assert.equal(res2.status, 400);
  assert.ok(res2.body.error);

  assert.equal((await app.list()).length, 0);
});

test('đặt lịch đúng thời điểm hiện tại trở đi được nhận', async (t) => {
  const app = await startApp(t);
  assert.equal((await app.book('2030-01-15', '10:00', '11:00')).status, 201);
  assert.equal((await app.list()).length, 1);
});

test('thiếu thông tin đặt phòng bị từ chối', async (t) => {
  const app = await startApp(t);
  const res = await app.book('2030-01-16', '09:00', '10:00', '');
  assert.equal(res.status, 400);
  assert.ok(res.body.error);

  assert.equal((await app.list()).length, 0);
});

test('hủy lịch hợp lệ đổi trạng thái sang Đã hủy và mở lại khung giờ để đặt mới', async (t) => {
  const app = await startApp(t);
  const first = await app.book('2030-01-16', '09:00', '10:00');
  assert.equal(first.status, 201);

  const cancelled = await app.cancel(first.body.id);
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.status, 'Đã hủy');

  const second = await app.book('2030-01-16', '09:00', '10:00');
  assert.equal(second.status, 201);

  const list = await app.list();
  assert.equal(list.length, 2);
  assert.equal(list[0].status, 'Đã hủy');
  assert.equal(list[1].status, 'Đã đặt');
});

test('không thể hủy lịch khi đã đến hoặc quá giờ bắt đầu', async (t) => {
  const app = await startApp(t, '2030-01-15T10:00');
  const created = await app.book('2030-01-15', '14:00', '15:00');
  assert.equal(created.status, 201);

  app.setNow('2030-01-15T14:00');
  const res1 = await app.cancel(created.body.id);
  assert.equal(res1.status, 400);
  assert.ok(res1.body.error);

  app.setNow('2030-01-15T14:30');
  const res2 = await app.cancel(created.body.id);
  assert.equal(res2.status, 400);
  assert.ok(res2.body.error);

  assert.equal((await app.list())[0].status, 'Đã đặt');
});

test('không thể hủy lịch đã hủy trước đó', async (t) => {
  const app = await startApp(t);
  const created = await app.book('2030-01-16', '09:00', '10:00');
  assert.equal(created.status, 201);

  const firstCancel = await app.cancel(created.body.id);
  assert.equal(firstCancel.status, 200);

  const secondCancel = await app.cancel(created.body.id);
  assert.equal(secondCancel.status, 409);
  assert.ok(secondCancel.body.error);
});

test('hủy lịch không tồn tại trả về 404', async (t) => {
  const app = await startApp(t);
  const res = await app.cancel(999);
  assert.equal(res.status, 404);
  assert.ok(res.body.error);
});
