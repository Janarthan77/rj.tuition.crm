const http = require('http');

const req = http.request({
  hostname: 'localhost',
  port: 3006,
  path: '/api/homework',
  method: 'GET',
}, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Response:', data.substring(0, 500));
  });
});

req.on('error', e => console.error(e));
req.end();
