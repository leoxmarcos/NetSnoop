const { PrismaClient } = require('@prisma/client');
const { deepScanDevice } = require('./scanner');

const prisma = new PrismaClient();
const queue = [];
let isProcessing = false;

async function addScanJob(mac, type = 'DEEP') {
  queue.push({ mac, type });
  console.log(`[Queue] Added job for MAC: ${mac} (Type: ${type}). Queue size: ${queue.length}`);
  processQueue();
}

async function processQueue() {
  if (isProcessing || queue.length === 0) return;
  isProcessing = true;

  while (queue.length > 0) {
    const job = queue.shift();
    const { mac, type } = job;
    
    console.log(`[Worker] Processing ${type} scan for MAC: ${mac}`);

    try {
      const device = await prisma.device.findUnique({ where: { macAddress: mac } });
      if (!device) {
        console.error(`[Worker] Device with MAC ${mac} not found`);
        continue;
      }

      const scanResult = await prisma.scanResult.create({
        data: {
          deviceId: device.id,
          scanType: type,
          status: 'PENDING',
        }
      });

      if (type === 'DEEP') {
        const enriched = await deepScanDevice({ ip: device.ipAddress, mac: device.macAddress });
        
        await prisma.device.update({
          where: { id: device.id },
          data: {
            openPorts: JSON.stringify(enriched.open_ports || []),
            status: enriched.status || 'ACTIVE',
            riskScore: enriched.risk_score || 0,
            findings: JSON.stringify(enriched.findings || []),
            lastSeen: new Date(),
          }
        });

        await prisma.scanResult.update({
          where: { id: scanResult.id },
          data: { status: 'COMPLETED', details: JSON.stringify(enriched) }
        });
        
        console.log(`[Worker] Finished DEEP scan for MAC: ${mac}`);
      }
    } catch (err) {
      console.error(`[Worker] Error scanning MAC ${mac}:`, err);
    }
  }

  isProcessing = false;
}

module.exports = { addScanJob };
