import React from 'react';

function SummaryBar({ devices }) {
  const totalDevices = devices.length;
  const highRiskDevices = devices.filter((d) => d.open_ports && d.open_ports.length > 0).length;

  return (
    <div className="summary-bar">
      <div className="summary-card">
        <span className="summary-title">Total Devices Online</span>
        <span className="summary-value">{totalDevices}</span>
      </div>
      <div className="summary-card danger">
        <span className="summary-title">High Risk Devices</span>
        <span className="summary-value">{highRiskDevices}</span>
      </div>
    </div>
  );
}

export default SummaryBar;
