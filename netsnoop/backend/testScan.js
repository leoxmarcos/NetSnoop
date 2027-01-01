const { scanNetwork } = require('./src/scanner');

async function test() {
  console.log('Testing scanNetwork()...');
  try {
    const devices = await scanNetwork();
    console.log('Final Result:', JSON.stringify(devices, null, 2));
  } catch (error) {
    console.error('Error during test:', error);
  }
}

test();
