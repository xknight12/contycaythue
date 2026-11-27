const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const REVIEWS_FILE = path.join(DATA_DIR, 'reviews.json');
const ADMIN_PIN = process.env.ADMIN_PIN || '1234';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2'
};

const BOOSTERS = [
  {
    id: 'sy-succubus',
    name: 'Sỹ Succubus',
    epithet: 'Thợ Săn Cò Hưng Yên',
    slogan: 'Kỹ Thuật Tối Thượng: Hấp Tính Chó Đại Ma Pháp!!!',
    role: 'Jungler',
    roleLabel: 'Jungler / Carry Chủ Lực',
    badge: 'Thợ Săn Hưng Yên',
    image: 'assets/sy-succubus.jpg',
    accent: '#f43f8e',
    accentSoft: 'rgba(244, 63, 142, 0.25)',
    winrate: 96.4,
    completedOrders: 618,
    maxStars: 268,
    avgTime: '6 - 12 giờ',
    status: 'available',
    statusText: 'Sẵn sàng nhận đơn',
    heroes: ['Lancelot', 'Ling', 'Suyou', 'Hayabusa', 'Fanny'],
    bio: 'Thợ Săn Cò khét tiếng đất Hưng Yên với bí kỹ Hấp Tính Chó Đại Ma Pháp. Chuyên cày Vinh Quang Thần Thoại — Chí Tôn Thần Thoại, tỷ lệ MVP trên 88% mỗi mùa.'
  },
  {
    id: 'khang-pablo',
    name: 'Khang Pablo',
    epithet: 'Thần Hủy Diệt • Kẻ Hủy Diệt Key Vi En',
    slogan: 'Thần Hủy Diệt Xứ Sở An Giang',
    role: 'Jungler',
    roleLabel: 'Jungler / Sát Thủ Hủy Diệt',
    badge: 'Thần Hủy Diệt',
    image: 'assets/khang-pablo.jpg',
    accent: '#a855f7',
    accentSoft: 'rgba(168, 85, 247, 0.26)',
    winrate: 96.1,
    completedOrders: 534,
    maxStars: 245,
    avgTime: '6 - 12 giờ',
    status: 'available',
    statusText: 'Sẵn sàng nhận đơn',
    heroes: ['Fanny', 'Lancelot', 'Hayabusa', 'Nolan', 'Joy'],
    bio: 'Thần Hủy Diệt đến từ xứ sở An Giang — một chiêu Hakai quét sạch đội hình địch. Chuyên gánh rank cao Vinh Quang & Chí Tôn Thần Thoại với tốc độ lăn cầu tuyết nghẹt thở.'
  },
  {
    id: 'namruto',
    name: 'Namruto',
    epithet: 'Anh Hùng Đọc Lệnh',
    slogan: 'Lục Đạo Macro — Đọc Map Như Hack',
    role: 'Mid',
    roleLabel: 'Mid Lane / Shotcaller',
    badge: 'Đọc Lệnh Macro',
    image: 'assets/namruto.jpg',
    accent: '#ff8a1f',
    accentSoft: 'rgba(255, 138, 31, 0.22)',
    winrate: 95.1,
    completedOrders: 492,
    maxStars: 215,
    avgTime: '8 - 14 giờ',
    status: 'available',
    statusText: 'Sẵn sàng nhận đơn',
    heroes: ['Kagura', 'Valentina', 'Zhuxin', 'Luo Yi', 'Pharsa'],
    bio: 'Bộ não chiến thuật của biệt đội. Chuyên kéo Duo/Trio điều phối giao tranh tổng, kiểm soát Lord/Rùa chuẩn từng giây.'
  },
  {
    id: 'nghia-sasuke',
    name: 'Nghĩa Sasuke',
    epithet: 'Ninja Đọc Lệnh',
    slogan: 'Susanoo Sát Thủ — Chốt Hạ Trong 1 Nhịp',
    role: 'Gold',
    roleLabel: 'Gold Lane / Assassin',
    badge: 'Sát Thủ Chốt Hạ',
    image: 'assets/nghia-sasuke.jpg',
    accent: '#9b5cff',
    accentSoft: 'rgba(155, 92, 255, 0.24)',
    winrate: 94.8,
    completedOrders: 445,
    maxStars: 198,
    avgTime: '8 - 16 giờ',
    status: 'busy',
    statusText: 'Đang chạy 1 đơn',
    heroes: ['Beatrix', 'Granger', 'Harith', 'Hayabusa', 'Claude'],
    bio: 'Đôi mắt Sharingan đọc vị trí xạ thủ địch cực gắt. Chuyên trị kèo lật kèo phút 20 và cày MMR Top Tướng Việt Nam.'
  },
  {
    id: 'viet-bo-hung',
    name: 'Việt Bọ Hung',
    epithet: 'CELL • Côn Trùng Long Biên',
    slogan: 'Thể Hoàn Hảo — Độc Bá Đường EXP',
    role: 'EXP',
    roleLabel: 'EXP Lane / Đấu Sĩ Bất Tử',
    badge: 'Trùm Long Biên',
    image: 'assets/viet-bo-hung.jpg',
    accent: '#22c55e',
    accentSoft: 'rgba(34, 197, 94, 0.22)',
    winrate: 94.3,
    completedOrders: 389,
    maxStars: 184,
    avgTime: '8 - 16 giờ',
    status: 'available',
    statusText: 'Sẵn sàng nhận đơn',
    heroes: ['Chou', 'Arlott', 'Yu Zhong', 'Lukas', 'Angela'],
    bio: 'Chiến thần cánh EXP Long Biên, solo kill đối thủ từ cấp 2. Kèo nào khó có Cell cân cả đội hình, đặc biệt mạnh khi kéo cặp.'
  },
  {
    id: 'phuc-picolo',
    name: 'Phúc Pi Cố Lô',
    epithet: 'Chiến Binh Namek',
    slogan: 'Rời xa quê hương Namek để tìm lý tưởng sống',
    role: 'Roam',
    roleLabel: 'Roamer / Mở Giao Tranh',
    badge: 'Lá Chắn Thép',
    image: 'assets/phuc-picolo.jpg',
    accent: '#4ade80',
    accentSoft: 'rgba(74, 222, 128, 0.22)',
    winrate: 94.6,
    completedOrders: 312,
    maxStars: 176,
    avgTime: '10 - 18 giờ',
    status: 'available',
    statusText: 'Sẵn sàng nhận đơn',
    heroes: ['Tigreal', 'Khufra', 'Minotaur', 'Chou', 'Mathilda'],
    bio: 'Tướng quân Namek với những pha Tốc Biến + Ulti gom 5 người chuẩn từng milimet. Bảo kê chủ lực và dẫn nhịp kéo rank siêu an toàn.'
  },
  {
    id: 'dat-buu',
    name: 'Đạt Buu',
    epithet: 'Thuận Theo Ma Nhân',
    slogan: 'Hấp Thụ Mọi Meta — Cày Đêm Không Nghỉ',
    role: 'Flex',
    roleLabel: 'Đa Năng / Cày Winrate & MMR',
    badge: 'Ma Nhân Cày Đêm',
    image: 'assets/dat-buu.jpg',
    accent: '#ec4899',
    accentSoft: 'rgba(236, 72, 153, 0.24)',
    winrate: 95.5,
    completedOrders: 410,
    maxStars: 204,
    avgTime: '6 - 14 giờ',
    status: 'busy',
    statusText: 'Đang chạy 1 đơn',
    heroes: ['Fanny', 'Julian', 'Fredrinn', 'Joy', 'Nolan'],
    bio: 'Chơi mượt mọi vị trí, đặc trị cày siêu tốc xuyên đêm và cứu chuỗi thua đỏ lòm. Gặp Đạt Buu là chỉ có chuỗi thắng xanh mướt.'
  }
];

function ensureDataFiles() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(ORDERS_FILE)) {
    fs.writeFileSync(ORDERS_FILE, '[]', 'utf8');
  }
  if (!fs.existsSync(REVIEWS_FILE)) {
    fs.writeFileSync(REVIEWS_FILE, '[]', 'utf8');
  }
}

function readJson(filePath) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sanitizePublicOrder(order) {
  const copy = { ...order };
  delete copy.accountPassword;
  if (copy.accountContact) {
    const str = String(copy.accountContact);
    copy.accountContactMasked = str.length > 4 ? `${str.slice(0, 3)}***${str.slice(-2)}` : '***';
    delete copy.accountContact;
  }
  return copy;
}

function generateOrderCode(existingOrders) {
  const existing = new Set(existingOrders.map((o) => o.code.toUpperCase()));
  for (let i = 0; i < 20; i++) {
    const num = crypto.randomInt(1000, 9999);
    const code = `ZB-${num}`;
    if (!existing.has(code)) return code;
  }
  return `ZB-${Date.now().toString().slice(-5)}`;
}

function serveStaticFile(req, res, pathname) {
  let relPath = pathname === '/' ? '/index.html' : pathname;
  try {
    relPath = decodeURIComponent(relPath);
  } catch {
    res.writeHead(400);
    return res.end('Bad Request');
  }

  const safePath = path.normalize(path.join(PUBLIC_DIR, relPath));
  if (!safePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.stat(safePath, (err, stats) => {
    if (err || !stats.isFile()) {
      const indexFile = path.join(PUBLIC_DIR, 'index.html');
      fs.readFile(indexFile, (indexErr, data) => {
        if (indexErr) {
          res.writeHead(404);
          return res.end('Not Found');
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(data);
      });
      return;
    }

    const ext = path.extname(safePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stats.size - 1;
      if (Number.isNaN(start) || start >= stats.size || end >= stats.size) {
        res.writeHead(416, { 'Content-Range': `bytes */${stats.size}` });
        return res.end();
      }
      const chunkSize = end - start + 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stats.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType
      });
      fs.createReadStream(safePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Length': stats.size,
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': ext === '.html' || ext === '.js' || ext === '.css' ? 'no-cache' : 'public, max-age=86400'
    });
    fs.createReadStream(safePath).pipe(res);
  });
}

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;
  const method = req.method.toUpperCase();
  const isAdmin = req.headers['x-admin-pin'] === ADMIN_PIN;

  if (pathname === '/api/health' && method === 'GET') {
    return sendJson(res, 200, { ok: true, service: 'Z-Boost MLBB API' });
  }

  if (pathname === '/api/boosters' && method === 'GET') {
    const orders = readJson(ORDERS_FILE);
    const enriched = BOOSTERS.map((b) => {
      const activeCount = orders.filter(
        (o) => o.assignedBoosterId === b.id && o.status === 'in_progress'
      ).length;
      return {
        ...b,
        activeOrders: activeCount,
        status: activeCount > 0 ? 'busy' : 'available',
        statusText: activeCount > 0 ? `Đang cày ${activeCount} đơn` : 'Sẵn sàng nhận đơn'
      };
    });
    return sendJson(res, 200, { boosters: enriched });
  }

  if (pathname === '/api/admin/verify' && method === 'POST') {
    try {
      const body = await parseBody(req);
      if (String(body.pin || '') === ADMIN_PIN) {
        return sendJson(res, 200, { ok: true });
      }
      return sendJson(res, 401, { error: 'Mã PIN quản trị không đúng.' });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/orders' && method === 'GET') {
    const orders = readJson(ORDERS_FILE);
    const list = isAdmin ? orders : orders.map(sanitizePublicOrder);
    return sendJson(res, 200, { orders: list });
  }

  if (pathname === '/api/orders' && method === 'POST') {
    try {
      const body = await parseBody(req);
      const customerName = String(body.customerName || '').trim();
      const gameId = String(body.gameId || '').trim();
      const contact = String(body.contact || '').trim();
      const serviceType = String(body.serviceType || 'rank').trim();

      if (!customerName || !gameId || !contact) {
        return sendJson(res, 400, {
          error: 'Vui lòng nhập đầy đủ Tên/Biệt danh, ID MLBB và Zalo/Facebook liên hệ.'
        });
      }

      const orders = readJson(ORDERS_FILE);
      const code = generateOrderCode(orders);
      const boosterId = body.boosterId && body.boosterId !== 'auto'
        ? body.boosterId
        : BOOSTERS[orders.length % BOOSTERS.length].id;
      const booster = BOOSTERS.find((b) => b.id === boosterId) || BOOSTERS[0];

      const totalUnits = Math.max(1, Number(body.totalUnits) || 1);
      const finalPrice = Math.max(10000, Number(body.finalPrice) || 50000);

      const newOrder = {
        code,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: 'pending',
        serviceType,
        serviceLabel: String(body.serviceLabel || 'Cày Rank MLBB'),
        fromLabel: String(body.fromLabel || ''),
        toLabel: String(body.toLabel || ''),
        unitLabel: String(body.unitLabel || 'Sao'),
        totalUnits,
        completedUnits: 0,
        estimatedTime: String(body.estimatedTime || '8 - 16 giờ'),
        addons: Array.isArray(body.addons) ? body.addons.slice(0, 8) : [],
        heroNote: String(body.heroNote || '').trim(),
        voucher: String(body.voucher || '').trim().toUpperCase(),
        basePrice: Number(body.basePrice) || finalPrice,
        discountAmount: Number(body.discountAmount) || 0,
        finalPrice,
        paymentMethod: String(body.paymentMethod || 'VietQR'),
        loginMethod: String(body.loginMethod || 'Moonton'),
        customerName,
        gameId,
        serverId: String(body.serverId || '').trim(),
        accountContact: contact,
        customerNote: String(body.customerNote || '').trim(),
        assignedBoosterId: booster.id,
        assignedBoosterName: booster.name,
        winrate: 100,
        matchLogs: [
          {
            time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
            hero: 'Hệ thống',
            kda: '-',
            result: 'INFO',
            note: `Đơn ${code} đã được tiếp nhận và phân công cho ${booster.name}.`
          }
        ]
      };

      orders.unshift(newOrder);
      writeJson(ORDERS_FILE, orders);
      return sendJson(res, 201, { order: sanitizePublicOrder(newOrder) });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  const orderMatch = pathname.match(/^\/api\/orders\/([A-Za-z0-9_-]+)$/);
  if (orderMatch) {
    const code = orderMatch[1].toUpperCase();
    const orders = readJson(ORDERS_FILE);
    const idx = orders.findIndex((o) => o.code.toUpperCase() === code);

    if (method === 'GET') {
      if (idx === -1) {
        return sendJson(res, 404, { error: `Không tìm thấy mã đơn ${code}. Vui lòng kiểm tra lại.` });
      }
      const order = orders[idx];
      const booster = BOOSTERS.find((b) => b.id === order.assignedBoosterId) || BOOSTERS[0];
      return sendJson(res, 200, {
        order: isAdmin ? order : sanitizePublicOrder(order),
        booster
      });
    }

    if (method === 'PATCH') {
      if (!isAdmin) return sendJson(res, 401, { error: 'Cần quyền quản trị (PIN).' });
      if (idx === -1) return sendJson(res, 404, { error: 'Không tìm thấy đơn hàng.' });

      try {
        const body = await parseBody(req);
        const order = orders[idx];

        if (['pending', 'in_progress', 'completed', 'cancelled'].includes(body.status)) {
          order.status = body.status;
          if (body.status === 'completed') {
            order.completedUnits = order.totalUnits;
          }
        }
        if (typeof body.completedUnits === 'number') {
          order.completedUnits = Math.max(0, Math.min(order.totalUnits, Math.round(body.completedUnits)));
          if (order.completedUnits >= order.totalUnits && order.status === 'in_progress') {
            order.status = 'completed';
          }
        }
        if (typeof body.winrate === 'number') {
          order.winrate = Math.max(0, Math.min(100, Math.round(body.winrate)));
        }
        if (body.assignedBoosterId) {
          const found = BOOSTERS.find((b) => b.id === body.assignedBoosterId);
          if (found) {
            order.assignedBoosterId = found.id;
            order.assignedBoosterName = found.name;
          }
        }
        if (body.newMatch && body.newMatch.hero) {
          order.matchLogs = Array.isArray(order.matchLogs) ? order.matchLogs : [];
          order.matchLogs.unshift({
            time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
            hero: String(body.newMatch.hero).trim(),
            kda: String(body.newMatch.kda || '12/1/7').trim(),
            result: body.newMatch.result === 'DEFEAT' ? 'DEFEAT' : 'VICTORY',
            note: String(body.newMatch.note || 'MVP • +1 Sao').trim()
          });
        }
        order.updatedAt = new Date().toISOString();
        orders[idx] = order;
        writeJson(ORDERS_FILE, orders);
        return sendJson(res, 200, { order });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    if (method === 'DELETE') {
      if (!isAdmin) return sendJson(res, 401, { error: 'Cần quyền quản trị (PIN).' });
      if (idx === -1) return sendJson(res, 404, { error: 'Không tìm thấy đơn hàng.' });
      orders.splice(idx, 1);
      writeJson(ORDERS_FILE, orders);
      return sendJson(res, 200, { ok: true });
    }
  }

  if (pathname === '/api/reviews' && method === 'GET') {
    const reviews = readJson(REVIEWS_FILE);
    return sendJson(res, 200, { reviews });
  }

  if (pathname === '/api/reviews' && method === 'POST') {
    try {
      const body = await parseBody(req);
      const author = String(body.author || '').trim();
      const content = String(body.content || '').trim();
      const rating = Math.max(1, Math.min(5, Number(body.rating) || 5));

      if (!author || !content) {
        return sendJson(res, 400, { error: 'Vui lòng nhập tên và nội dung đánh giá.' });
      }

      const reviews = readJson(REVIEWS_FILE);
      const review = {
        id: `rev-${Date.now()}`,
        author,
        rankTag: String(body.rankTag || 'Thần Thoại • Khách Verified').trim(),
        boosterName: String(body.boosterName || 'Biệt Đội Z-Boost').trim(),
        rating,
        content,
        createdAt: new Date().toISOString()
      };
      reviews.unshift(review);
      writeJson(REVIEWS_FILE, reviews);
      return sendJson(res, 201, { review });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  return sendJson(res, 404, { error: 'API endpoint not found' });
}

ensureDataFiles();

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (urlObj.pathname.startsWith('/api/')) {
    handleApi(req, res, urlObj);
  } else {
    serveStaticFile(req, res, urlObj.pathname);
  }
});

server.listen(PORT, () => {
  console.log(`Z-Boost MLBB server running at http://localhost:${PORT}`);
});
