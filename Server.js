const http = require('http');
const WebSocket = require('ws');

const port = process.env.PORT || 8080;

// Tạo HTTP server để Render kiểm tra trạng thái sống (Health Check)
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Server Loa R1 dang hoat dong!');
});

// Gắn WebSocket vào chung HTTP server
const wss = new WebSocket.Server({ server });
const speakers = new Map();

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, 'http://localhost');
  const speakerId = url.searchParams.get('speakerId');
  const isPhone = url.searchParams.get('role') === 'phone';
  
  if (speakerId) speakers.set(speakerId, ws);
  console.log(isPhone ? 'Dien thoai ket noi' : 'Loa ket noi: ' + speakerId);

  // Giữ kết nối không bị ngắt bởi tường lửa của Render/Railway (Ping mỗi 30s)
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data);
      if (isPhone && msg.speakerId) {
        const speaker = speakers.get(msg.speakerId);
        if (speaker && speaker.readyState === WebSocket.OPEN) {
          speaker.send(JSON.stringify(msg));
        } else {
          ws.send(JSON.stringify({ type: 'error', message: 'Loa chua online: ' + msg.speakerId }));
        }
      }
    } catch (e) {
      console.error(e);
    }
  });

  ws.on('close', () => {
    if (speakerId) speakers.delete(speakerId);
  });
});

// Tự động dọn dẹp các kết nối loa bị rớt mạng đột ngột
setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 30000);

server.listen(port, () => {
  console.log('Server chay o port ' + port);
});
