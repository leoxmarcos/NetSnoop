const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { addScanJob } = require('../localQueue');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/dashboard/analytics
router.get('/dashboard/analytics', async (req, res) => {
  try {
    const total = await prisma.device.count();
    const online = await prisma.device.count({ where: { status: 'ACTIVE' } });
    const secure = await prisma.device.count({ where: { riskScore: 0 } });
    const risky = await prisma.device.count({ where: { riskScore: { gt: 0 } } });

    res.json({ total, online, secure, risky });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// GET /api/network/topology
router.get('/network/topology', async (req, res) => {
  try {
    const devices = await prisma.device.findMany();
    // Transform into a hierarchical format
    const root = { id: 'Router', group: 'router', status: 'secure' };
    const nodes = [root];
    const links = [];

    devices.forEach(d => {
      const isRisky = d.riskScore > 0 || d.status === 'CRITICAL' || d.status === 'HIGH';
      nodes.push({
        id: d.ipAddress || d.macAddress,
        name: d.customName || d.hostname || d.ipAddress || d.macAddress,
        status: isRisky ? 'risky' : 'secure',
        vendor: d.vendor,
      });
      links.push({
        source: root.id,
        target: d.ipAddress || d.macAddress,
      });
    });

    res.json({ nodes, links });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch topology' });
  }
});

// GET /api/devices
router.get('/devices', async (req, res) => {
  try {
    const { page = 1, limit = 10, tab = 'All', segmentId, search } = req.query;
    
    const pageNumber = parseInt(page);
    const pageSize = parseInt(limit);
    const skip = (pageNumber - 1) * pageSize;

    const where = {};

    if (tab === 'Online') {
      where.status = 'ACTIVE';
    } else if (tab === 'Secure') {
      where.riskScore = 0;
    } else if (tab === 'Risky') {
      where.riskScore = { gt: 0 };
    } else if (tab === 'New') {
      where.createdAt = { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) };
    }

    if (segmentId) {
      where.segmentId = parseInt(segmentId);
    }

    if (search) {
      where.OR = [
        { ipAddress: { contains: search, mode: 'insensitive' } },
        { macAddress: { contains: search, mode: 'insensitive' } },
        { customName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [devices, total] = await Promise.all([
      prisma.device.findMany({ where, skip, take: pageSize, orderBy: { lastSeen: 'desc' } }),
      prisma.device.count({ where })
    ]);

    res.json({
      devices,
      pagination: {
        total,
        page: pageNumber,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize)
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch devices' });
  }
});

// POST /api/scan/trigger
router.post('/scan/trigger', async (req, res) => {
  const { mac, type = 'DEEP' } = req.body;
  if (!mac) {
    return res.status(400).json({ error: 'MAC address is required' });
  }

  try {
    await addScanJob(mac, type);
    res.status(202).json({ message: 'Scan job enqueued successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to enqueue scan job' });
  }
});

// GET /api/dhcp/monitor
router.get('/dhcp/monitor', (req, res) => {
  res.json({ message: 'DHCP Monitor Placeholder', data: [] });
});

// GET /api/segments
router.get('/segments', async (req, res) => {
  try {
    const segments = await prisma.networkSegment.findMany();
    res.json(segments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch segments' });
  }
});

module.exports = router;
