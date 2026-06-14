const https = require('https');
const fs = require('fs');

https.get('https://www.lyzr.ai/', (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    fs.writeFileSync('lyzr.html', data);
    console.log('Saved to lyzr.html');
  });
}).on("error", (err) => {
  console.log("Error: " + err.message);
});
