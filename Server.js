const WebSocket = require('ws');
const port = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port });
const speakers = new Map();

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, 'http://localhost');
  const speakerId = url.searchParams.get('speakerId');
  const isPhone = url.searchParams.get('role') === 'phone';
  if (speakerId) speakers.set(speakerId, ws);
  console.log(isPhone ? 'Dien thoai ket noi' : 'Loa ket noi: ' + speakerId);

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data);
      if (isPhone && msg.speakerId) {
        const speaker = speakers.get(msg.speakerId);
        if (speaker && speaker.readyState === WebSocket.OPEN) {
          speaker.send(JSON.stringify(msg));
        } else {
          ws.send(JSON.stringify({type:'error', message:'Loa chua online: '+msg.speakerId}));
        }
      }
    } catch(e) { console.error(e); }
  });
  ws.on('close', () => { if (speakerId) speakers.delete(speakerId); });
});
console.log('Server chay o port ' + port);
