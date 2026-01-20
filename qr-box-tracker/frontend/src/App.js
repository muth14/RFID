import React, { useState } from 'react';
import './App.css';

// Mock data for demonstration
const mockBoxes = [
  { id: 'BOX-001', status: 'DELIVERED', usageCount: 5, condition: 'GOOD', lastDelivery: '2024-01-15' },
  { id: 'BOX-002', status: 'IN_TRANSIT', usageCount: 3, condition: 'GOOD', lastDelivery: '2024-01-14' },
  { id: 'BOX-003', status: 'RETURNED', usageCount: 8, condition: 'FAIR', lastDelivery: '2024-01-13' },
  { id: 'BOX-004', status: 'DAMAGED', usageCount: 12, condition: 'DAMAGED', lastDelivery: '2024-01-12' },
];

const mockDeliveries = [
  { id: 'DEL-001', boxId: 'BOX-001', agent: 'John Doe', status: 'DELIVERED', timestamp: '2024-01-15 14:30', address: '123 Main St' },
  { id: 'DEL-002', boxId: 'BOX-002', agent: 'Jane Smith', status: 'IN_TRANSIT', timestamp: '2024-01-15 12:00', address: '456 Oak Ave' },
  { id: 'DEL-003', boxId: 'BOX-003', agent: 'Mike Johnson', status: 'DELIVERED', timestamp: '2024-01-14 16:45', address: '789 Pine Rd' },
];

function App() {
  const [currentInterface, setCurrentInterface] = useState('agent');
  const [selectedBox, setSelectedBox] = useState('');
  const [deliveryPhoto, setDeliveryPhoto] = useState(null);
  const [deliveryNotes, setDeliveryNotes] = useState('');

  // Interface Components
  const AgentInterface = () => (
    <div className="interface-container">
      <div className="header">
        <h1>📱 Delivery Agent Interface</h1>
        <p>Scan QR codes and mark deliveries as complete</p>
      </div>

      <div className="qr-scanner-section">
        <div className="qr-scanner-placeholder">
          <div className="camera-icon">📷</div>
          <p>QR Code Scanner</p>
          <button className="scan-button">Start Camera</button>
        </div>
      </div>

      <div className="manual-input">
        <h3>Or Enter Box ID Manually</h3>
        <input 
          type="text" 
          placeholder="Enter Box ID (e.g., BOX-001)"
          value={selectedBox}
          onChange={(e) => setSelectedBox(e.target.value)}
          className="box-input"
        />
        <button className="lookup-button">Look Up Box</button>
      </div>

      {selectedBox && (
        <div className="delivery-form">
          <h3>📦 Box: {selectedBox}</h3>
          <div className="form-group">
            <label>Upload Delivery Photo:</label>
            <input 
              type="file" 
              accept="image/*" 
              onChange={(e) => setDeliveryPhoto(e.target.files[0])}
              className="file-input"
            />
          </div>
          <div className="form-group">
            <label>Delivery Notes:</label>
            <textarea 
              placeholder="Optional delivery notes..."
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              className="notes-input"
            />
          </div>
          <button className="deliver-button">✅ Mark as Delivered</button>
        </div>
      )}
    </div>
  );

  const ManufacturerInterface = () => (
    <div className="interface-container">
      <div className="header">
        <h1>🏭 Manufacturer Interface</h1>
        <p>Track box lifecycle and reuse statistics</p>
      </div>

      <div className="search-section">
        <input 
          type="text" 
          placeholder="Enter Box ID or scan QR code"
          className="search-input"
        />
        <button className="search-button">🔍 Search</button>
      </div>

      <div className="box-stats">
        <h3>📊 Box Usage Statistics</h3>
        <div className="stats-grid">
          {mockBoxes.map(box => (
            <div key={box.id} className="box-card">
              <h4>{box.id}</h4>
              <div className="stat-item">
                <span className="label">Status:</span>
                <span className={`status ${box.status.toLowerCase()}`}>{box.status}</span>
              </div>
              <div className="stat-item">
                <span className="label">Usage Count:</span>
                <span className="value">{box.usageCount} times</span>
              </div>
              <div className="stat-item">
                <span className="label">Condition:</span>
                <span className={`condition ${box.condition.toLowerCase()}`}>{box.condition}</span>
              </div>
              <div className="stat-item">
                <span className="label">Last Delivery:</span>
                <span className="value">{box.lastDelivery}</span>
              </div>
              <div className="lifecycle-bar">
                <div 
                  className="lifecycle-progress" 
                  style={{width: `${(box.usageCount / 50) * 100}%`}}
                ></div>
              </div>
              <p className="lifecycle-text">{box.usageCount}/50 recommended uses</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const AdminInterface = () => (
    <div className="interface-container">
      <div className="header">
        <h1>🛠️ Admin Dashboard</h1>
        <p>Complete system monitoring and control</p>
      </div>

      <div className="dashboard-stats">
        <div className="stat-card">
          <h3>📦 Total Boxes</h3>
          <div className="stat-number">{mockBoxes.length}</div>
        </div>
        <div className="stat-card">
          <h3>🚚 Deliveries Today</h3>
          <div className="stat-number">12</div>
        </div>
        <div className="stat-card">
          <h3>✅ Completed</h3>
          <div className="stat-number">8</div>
        </div>
        <div className="stat-card">
          <h3>⚠️ Issues</h3>
          <div className="stat-number">2</div>
        </div>
      </div>

      <div className="admin-sections">
        <div className="admin-section">
          <h3>📋 Recent Deliveries</h3>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Delivery ID</th>
                  <th>Box ID</th>
                  <th>Agent</th>
                  <th>Status</th>
                  <th>Time</th>
                  <th>Address</th>
                </tr>
              </thead>
              <tbody>
                {mockDeliveries.map(delivery => (
                  <tr key={delivery.id}>
                    <td>{delivery.id}</td>
                    <td>{delivery.boxId}</td>
                    <td>{delivery.agent}</td>
                    <td><span className={`status ${delivery.status.toLowerCase()}`}>{delivery.status}</span></td>
                    <td>{delivery.timestamp}</td>
                    <td>{delivery.address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="admin-section">
          <h3>🔧 Quick Actions</h3>
          <div className="action-buttons">
            <button className="action-button">👥 Manage Users</button>
            <button className="action-button">📦 Manage Boxes</button>
            <button className="action-button">📊 Export Data</button>
            <button className="action-button">⚙️ System Settings</button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="App">
      <nav className="navigation">
        <div className="nav-brand">
          <h2>📱 QR Box Tracker</h2>
        </div>
        <div className="nav-buttons">
          <button 
            className={currentInterface === 'agent' ? 'nav-button active' : 'nav-button'}
            onClick={() => setCurrentInterface('agent')}
          >
            📱 Agent
          </button>
          <button 
            className={currentInterface === 'manufacturer' ? 'nav-button active' : 'nav-button'}
            onClick={() => setCurrentInterface('manufacturer')}
          >
            🏭 Manufacturer
          </button>
          <button 
            className={currentInterface === 'admin' ? 'nav-button active' : 'nav-button'}
            onClick={() => setCurrentInterface('admin')}
          >
            🛠️ Admin
          </button>
        </div>
      </nav>

      <main className="main-content">
        {currentInterface === 'agent' && <AgentInterface />}
        {currentInterface === 'manufacturer' && <ManufacturerInterface />}
        {currentInterface === 'admin' && <AdminInterface />}
      </main>

      <footer className="footer">
        <p>🚀 QR Box Tracking System - Demo Version</p>
        <p>Built with React • Mobile-First Design • Real-time Updates</p>
      </footer>
    </div>
  );
}

export default App;
