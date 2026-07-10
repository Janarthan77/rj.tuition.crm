const http = require('http');

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/users/cmr96zwiq00000', // Mock ID, shouldn't crash with 500, should give 404 or 401
  method: 'DELETE',
  headers: {
    'Content-Type': 'application/json'
  }
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log(`Status: ${res.statusCode}`);
    console.log(`Body: ${data}`);
  });
});

req.on('error', (e) => {
  console.error(`Problem with request: ${e.message}`);
});

req.end();
