const find = require('local-devices');

find().then(devices => {
  console.log(devices);
}).catch(console.error);
