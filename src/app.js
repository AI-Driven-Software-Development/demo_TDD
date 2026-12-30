import http from 'node:http';

const STATUS = {
  BOOKED: 'Đã đặt',
  CANCELLED: 'Đã hủy',
};

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return JSON.parse(raw);
}

function validateBooking({ room, date, start, end }, currentTime) {
  if (!room?.trim() || !date || !start || !end) {
    return { status: 400, error: 'Thiếu thông tin đặt phòng' };
  }
  if (start >= end) {
    return { status: 400, error: 'Giờ kết thúc phải sau giờ bắt đầu' };
  }
  if (`${date}T${start}` < currentTime) {
    return { status: 400, error: 'Không thể đặt lịch trong quá khứ' };
  }
  return null;
}

function hasTimeConflict(bookings, { room, date, start, end }) {
  return bookings.some((b) =>
    b.status === STATUS.BOOKED &&
    b.room === room &&
    b.date === date &&
    start < b.end &&
    b.start < end);
}

function validateCancellation(booking, currentTime) {
  if (!booking) {
    return { status: 404, error: 'Không tìm thấy lịch' };
  }
  if (booking.status === STATUS.CANCELLED) {
    return { status: 409, error: 'Lịch này đã được hủy trước đó' };
  }
  if (`${booking.date}T${booking.start}` <= currentTime) {
    return { status: 400, error: 'Không thể hủy lịch đã bắt đầu' };
  }
  return null;
}

// now: hàm trả về thời điểm hiện tại, dạng 'YYYY-MM-DDTHH:MM'
export function createApp({ now }) {
  const bookings = [];

  return http.createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };

    if (req.method === 'GET' && req.url === '/bookings') {
      return send(200, bookings);
    }

    if (req.method === 'POST' && req.url === '/bookings') {
      const payload = await readJson(req);
      const invalid = validateBooking(payload, now());
      if (invalid) return send(invalid.status, { error: invalid.error });
      if (hasTimeConflict(bookings, payload)) {
        return send(409, { error: 'Phòng đã có lịch trong giờ này' });
      }
      const { room, date, start, end } = payload;
      const booking = { id: bookings.length + 1, room, date, start, end, status: STATUS.BOOKED };
      bookings.push(booking);
      return send(201, booking);
    }

    const cancel = req.url.match(/^\/bookings\/(\d+)\/cancel$/);
    if (req.method === 'POST' && cancel) {
      const booking = bookings.find((b) => b.id === Number(cancel[1]));
      const invalid = validateCancellation(booking, now());
      if (invalid) return send(invalid.status, { error: invalid.error });
      booking.status = STATUS.CANCELLED;
      return send(200, booking);
    }

    send(404, { error: 'Không có đường dẫn này' });
  });
}
