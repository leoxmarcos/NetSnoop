const { DataTypes } = require('sequelize');
const sequelize = require('./db');

const DeviceLog = sequelize.define('DeviceLog', {
  mac_address: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  vendor: {
    type: DataTypes.STRING,
    defaultValue: 'Unknown Vendor',
  },
  open_ports: {
    type: DataTypes.JSON, 
  },
  status: {
    type: DataTypes.ENUM('ACTIVE', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL', 'QUARANTINED', 'TRUSTED', 'OFFLINE'),
    defaultValue: 'ACTIVE'
  },
  risk_score: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  custom_name: {
    type: DataTypes.STRING,
    allowNull: true
  },
  category: {
    type: DataTypes.ENUM('Me', 'Family', 'Guest', 'IoT', 'Unknown'),
    defaultValue: 'Unknown'
  },
  findings: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  action: {
    type: DataTypes.STRING,
    defaultValue: 'NONE'
  },
  timestamp: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  }
});

module.exports = DeviceLog;
