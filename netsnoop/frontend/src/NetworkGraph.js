import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import axios from 'axios';

function NetworkGraph({ devices, onNodeClick, isExpanded, onToggleExpand }) {
  const svgRef = useRef(null);
  const simulationRef = useRef(null);
  const containerRef = useRef(null);
  const linkRef = useRef(null);
  const nodeRef = useRef(null);
  const textRef = useRef(null);
  const zoomRef = useRef(null);
  const [networkSSID, setNetworkSSID] = useState('Gateway');

  useEffect(() => {
    const token = localStorage.getItem('token');
    axios.get('http://localhost:8000/api/network-info', {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      if (res.data && res.data.ssid) {
        setNetworkSSID(res.data.ssid);
      }
    })
    .catch(err => console.error('Failed to fetch SSID:', err));
  }, []);

  // Update center force when height changes (expand/collapse)
  useEffect(() => {
    if (!simulationRef.current || !svgRef.current) return;
    const width = svgRef.current.parentElement?.clientWidth || 900;
    const height = svgRef.current.parentElement?.clientHeight || 580;

    d3.select(svgRef.current).attr('viewBox', [0, 0, width, height]);
    simulationRef.current.force('center', d3.forceCenter(width / 2, height / 2));
    simulationRef.current.alpha(0.35).restart();
  }, [isExpanded]);

  useEffect(() => {
    if (!svgRef.current) return;

    const width = svgRef.current.parentElement?.clientWidth || 900;
    const height = svgRef.current.parentElement?.clientHeight || 580;

    const svg = d3.select(svgRef.current);
    
    // Initialize simulation & SVG container only once
    if (!simulationRef.current) {
      svg
        .attr('width', '100%')
        .attr('height', '100%')
        .attr('viewBox', [0, 0, width, height]);

      // Add grid background pattern
      const defs = svg.append('defs');
      const pattern = defs.append('pattern')
        .attr('id', 'grid')
        .attr('width', 40)
        .attr('height', 40)
        .attr('patternUnits', 'userSpaceOnUse');
      pattern.append('circle')
        .attr('cx', 20)
        .attr('cy', 20)
        .attr('r', 1)
        .attr('fill', 'rgba(254, 250, 224, 0.08)');

      svg.append('rect')
        .attr('width', '100%')
        .attr('height', '100%')
        .attr('fill', 'url(#grid)')
        .attr('class', 'graph-bg-rect');

      // Main zoomable container
      const container = svg.append('g').attr('class', 'graph-zoom-container');
      containerRef.current = container;

      // Create groups for links, nodes, and labels inside the zoomable container
      linkRef.current = container.append('g').attr('class', 'links');
      nodeRef.current = container.append('g').attr('class', 'nodes');
      textRef.current = container.append('g').attr('class', 'labels');

      // D3 Zoom & Pan behavior
      const zoom = d3.zoom()
        .scaleExtent([0.25, 4])
        .on('zoom', (event) => {
          container.attr('transform', event.transform);
        });
      zoomRef.current = zoom;
      svg.call(zoom);
      svg.on('dblclick.zoom', null); // disable double-click zoom to prevent abrupt jumps

      // Force simulation
      simulationRef.current = d3.forceSimulation()
        .force('link', d3.forceLink().id(d => d.id).distance(150))
        .force('charge', d3.forceManyBody().strength(-900))
        .force('center', d3.forceCenter(width / 2, height / 2))
        .force('collide', d3.forceCollide().radius(45));

      // Append global tooltip to body
      const tooltip = d3.select('body').selectAll('.d3-tooltip').data([0]);
      tooltip.enter().append('div')
        .attr('class', 'd3-tooltip')
        .style('position', 'absolute')
        .style('z-index', '9999')
        .style('pointer-events', 'none')
        .style('opacity', 0)
        .style('background', 'rgba(10, 14, 8, 0.96)')
        .style('backdrop-filter', 'blur(16px)')
        .style('border', '1px solid rgba(254, 250, 224, 0.2)')
        .style('border-radius', '12px')
        .style('padding', '1rem')
        .style('box-shadow', '0 12px 30px -5px rgba(0, 0, 0, 0.8)')
        .style('color', '#fefae0')
        .style('font-family', "'Outfit', -apple-system, sans-serif")
        .style('transition', 'opacity 0.2s ease');
    }

    const simulation = simulationRef.current;

    // Adapt simulation forces dynamically to node count
    const nodeCount = devices.length;
    const dynamicDistance = nodeCount > 25 ? 180 : nodeCount > 12 ? 150 : 125;
    const dynamicCharge = nodeCount > 25 ? -1100 : nodeCount > 12 ? -850 : -700;
    const dynamicCollide = nodeCount > 25 ? 40 : 45;

    simulation.force('link').distance(dynamicDistance);
    simulation.force('charge').strength(dynamicCharge);
    simulation.force('collide').radius(dynamicCollide);
    simulation.force('center', d3.forceCenter(width / 2, height / 2));

    const routerDevice = devices.find(d => d.is_gateway);
    const routerNode = { 
      id: 'Router', 
      group: 'router', 
      isRouter: true,
      ip: routerDevice ? routerDevice.ip : '192.168.1.1'
    };

    const deviceNodes = devices
      .filter(d => !d.is_gateway)
      .map(d => ({
        id: d.mac,
        ip: d.ip,
        vendor: d.vendor,
        hostname: d.hostname,
        custom_name: d.custom_name,
        open_ports: d.open_ports,
        risk_score: d.risk_score || 0,
        status: d.status || 'LOW',
        findings: d.findings || [],
        mac: d.mac,
        group: 'device',
        isRouter: false
      }));

    const newNodes = [routerNode, ...deviceNodes];
    const newLinks = deviceNodes.map(d => ({ source: 'Router', target: d.id }));

    // Merge nodes preserving x, y, vx, vy
    const oldNodes = new Map(simulation.nodes().map(d => [d.id, d]));
    const mergedNodes = newNodes.map(d => Object.assign(oldNodes.get(d.id) || {}, d));

    // Update simulation
    simulation.nodes(mergedNodes);
    simulation.force('link').links(newLinks);

    // Join Links
    const link = linkRef.current
      .selectAll('line')
      .data(newLinks, d => d.target.id || d.target);

    const linkEnter = link.enter().append('line')
      .attr('stroke', 'rgba(141, 160, 87, 0.45)')
      .attr('stroke-width', 2);
    
    link.exit().remove();
    const linkUpdate = linkEnter.merge(link);

    // Join Nodes
    const node = nodeRef.current
      .selectAll('circle')
      .data(mergedNodes, d => d.id);

    const nodeEnter = node.enter().append('circle')
      .attr('r', d => d.isRouter ? 30 : 20)
      .call(drag(simulation))
      .on('click', (event, d) => onNodeClick && onNodeClick(d))
      .style('cursor', 'pointer')
      .on('mouseover', (event, d) => {
        const tooltip = d3.select('.d3-tooltip');
        const hasOpenPorts = d.open_ports && d.open_ports.length > 0;
        
        let html = `
          <div style="font-weight: 600; font-size: 1.1rem; margin-bottom: 8px; border-bottom: 1px solid rgba(254, 250, 224, 0.15); padding-bottom: 4px; color: #fefae0;">
            ${d.isRouter ? networkSSID : (d.custom_name || d.hostname || d.vendor || d.ip)}
          </div>
          <div style="font-size: 0.9rem; margin-bottom: 4px;">
            <span style="color: #d4cfb4;">IP:</span> <span style="font-family: 'Courier New', monospace; color: #dda15e;">${d.ip}</span>
          </div>
        `;
        
        if (!d.isRouter) {
          html += `
            <div style="font-size: 0.9rem; margin-bottom: 4px;">
              <span style="color: #d4cfb4;">MAC:</span> <span style="font-family: 'Courier New', monospace; color: #fefae0;">${d.mac || 'N/A'}</span>
            </div>
            <div style="font-size: 0.9rem; margin-bottom: 8px;">
              <span style="color: #d4cfb4;">Vendor:</span> ${d.vendor || 'Unknown'}
            </div>
          `;
          
          if (hasOpenPorts) {
            html += `
              <div style="font-size: 0.9rem; margin-bottom: 4px;">
                <span style="color: #d4cfb4;">Open Ports:</span> 
                <span style="font-family: 'Courier New', monospace; color: #dda15e;">${d.open_ports.join(', ')}</span>
              </div>
            `;
          }

          // Risk Badge
          let badgeText = 'SECURE';
          let badgeBg = 'rgba(141, 160, 87, 0.2)';
          let badgeColor = '#8da057';
          let badgeBorder = 'rgba(141, 160, 87, 0.6)';

          if (d.status === 'MEDIUM') {
            badgeText = 'MEDIUM RISK';
            badgeBg = 'rgba(221, 161, 94, 0.25)';
            badgeColor = '#dda15e';
            badgeBorder = 'rgba(221, 161, 94, 0.6)';
          } else if (d.status === 'HIGH') {
            badgeText = 'HIGH RISK';
            badgeBg = 'rgba(188, 108, 37, 0.25)';
            badgeColor = '#bc6c25';
            badgeBorder = 'rgba(188, 108, 37, 0.6)';
          } else if (d.status === 'CRITICAL') {
            badgeText = 'CRITICAL RISK';
            badgeBg = 'rgba(188, 108, 37, 0.35)';
            badgeColor = '#fefae0';
            badgeBorder = 'rgba(188, 108, 37, 0.8)';
          } else if (d.status === 'QUARANTINED') {
            badgeText = 'QUARANTINED';
            badgeBg = 'rgba(64, 74, 48, 0.4)';
            badgeColor = '#d4cfb4';
            badgeBorder = 'rgba(254, 250, 224, 0.2)';
          }

          html += `
            <div style="margin-top: 8px;">
              <span style="background: ${badgeBg}; color: ${badgeColor}; padding: 3px 9px; border-radius: 99px; font-size: 0.8rem; font-weight: 600; border: 1px solid ${badgeBorder};">${badgeText}</span>
            </div>
          `;
        }

        tooltip.html(html)
          .style('opacity', 1)
          .style('left', (event.pageX + 15) + 'px')
          .style('top', (event.pageY + 15) + 'px');
      })
      .on('mousemove', (event) => {
        d3.select('.d3-tooltip')
          .style('left', (event.pageX + 15) + 'px')
          .style('top', (event.pageY + 15) + 'px');
      })
      .on('mouseout', () => {
        d3.select('.d3-tooltip').style('opacity', 0);
      });

    const nodeUpdate = nodeEnter.merge(node)
      .attr('r', d => d.isRouter ? 24 : 16)
      .attr('fill', d => {
        if (d.isRouter) return '#dda15e';
        if (d.status === 'QUARANTINED') return '#404a30';
        if (d.status === 'CRITICAL') return '#bc6c25';
        if (d.status === 'HIGH') return '#bc6c25';
        if (d.status === 'MEDIUM') return '#dda15e';
        if (d.open_ports && d.open_ports.length > 0) return '#bc6c25';
        return '#8da057';
      })
      .attr('stroke', d => {
        if (d.status === 'QUARANTINED') return 'rgba(254, 250, 224, 0.2)';
        if (d.isRouter) return 'rgba(221, 161, 94, 0.4)';
        
        switch (d.status) {
          case 'CRITICAL': return 'rgba(188, 108, 37, 0.5)';
          case 'HIGH': return 'rgba(188, 108, 37, 0.4)';
          case 'MEDIUM': return 'rgba(221, 161, 94, 0.4)';
          case 'LOW':
          default: return 'rgba(141, 160, 87, 0.4)';
        }
      })
      .attr('stroke-dasharray', d => d.status === 'QUARANTINED' ? '4,4' : 'none')
      .attr('opacity', d => d.status === 'QUARANTINED' ? 0.4 : 1)
      .attr('stroke-width', 8)
      .attr('class', d => d.status === 'HIGH' || d.status === 'CRITICAL' ? 'critical-pulse' : '')
      .attr('r', d => d.isRouter ? 30 : 20);

    node.exit().remove();

    // Join Labels
    const text = textRef.current
      .selectAll('text')
      .data(mergedNodes, d => d.id);

    const textEnter = text.enter().append('text')
      .attr('y', 40)
      .attr('text-anchor', 'middle')
      .style('fill', '#fefae0')
      .style('font-size', '12px')
      .style('font-weight', '500')
      .style('text-shadow', '0 2px 4px rgba(10, 14, 8, 0.95)')
      .style('pointer-events', 'none');

    const textUpdate = textEnter.merge(text)
      .text(d => {
        if (d.isRouter) return networkSSID;
        return d.custom_name || d.hostname || d.ip;
      });

    text.exit().remove();

    // Tick function
    simulation.on('tick', () => {
      linkUpdate
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);

      nodeUpdate
        .attr('cx', d => d.x)
        .attr('cy', d => d.y);

      textUpdate
        .attr('x', d => d.x)
        .attr('y', d => d.y + 36);
    });

    simulation.alpha(0.2).restart();

  }, [devices, onNodeClick]);

  function drag(simulation) {
    function dragstarted(event, d) {
      if (event.sourceEvent) event.sourceEvent.stopPropagation();
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }
    
    function dragged(event, d) {
      d.fx = event.x;
      d.fy = event.y;
    }
    
    function dragended(event, d) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }
    
    return d3.drag()
      .on('start', dragstarted)
      .on('drag', dragged)
      .on('end', dragended);
  }

  // Zoom control handlers
  const handleZoomIn = () => {
    if (svgRef.current && zoomRef.current) {
      d3.select(svgRef.current).transition().duration(250).call(zoomRef.current.scaleBy, 1.3);
    }
  };

  const handleZoomOut = () => {
    if (svgRef.current && zoomRef.current) {
      d3.select(svgRef.current).transition().duration(250).call(zoomRef.current.scaleBy, 0.7);
    }
  };

  const handleResetZoom = () => {
    if (svgRef.current && zoomRef.current) {
      d3.select(svgRef.current).transition().duration(350).call(zoomRef.current.transform, d3.zoomIdentity);
    }
  };

  return (
    <div className="graph-wrapper">
      {/* Top Left Topology Info Badge */}
      <div className="graph-info-badge">
        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#fefae0', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#8da057', boxShadow: '0 0 8px #8da057', display: 'inline-block' }}></span>
          Network Topology: {devices.length} Live Endpoints
        </span>
        <span style={{ fontSize: '0.72rem', color: '#d4cfb4' }}>
          Scroll to zoom &bull; Drag background to pan &bull; Drag nodes to arrange
        </span>
      </div>

      {/* Top Right Controls Toolbar */}
      <div className="graph-toolbar">
        <button 
          className="graph-tool-btn" 
          onClick={handleZoomIn}
          title="Zoom In"
        >
          Zoom In
        </button>
        <button 
          className="graph-tool-btn" 
          onClick={handleZoomOut}
          title="Zoom Out"
        >
          Zoom Out
        </button>
        <button 
          className="graph-tool-btn" 
          onClick={handleResetZoom}
          title="Reset Zoom & Center View"
        >
          ⟲ Reset View
        </button>
        {onToggleExpand && (
          <button 
            className="graph-tool-btn" 
            onClick={onToggleExpand}
            style={{ 
              background: isExpanded ? 'rgba(141, 160, 87, 0.25)' : 'rgba(254, 250, 224, 0.08)',
              borderColor: isExpanded ? '#8da057' : 'rgba(254, 250, 224, 0.2)',
              color: isExpanded ? '#fefae0' : '#fefae0'
            }}
            title={isExpanded ? "Collapse to standard size (580px)" : "Expand view height (760px)"}
          >
            {isExpanded ? '⤡ Compact (580px)' : '⤢ Expand (760px)'}
          </button>
        )}
      </div>

      <svg ref={svgRef}></svg>
    </div>
  );
}

export default NetworkGraph;
