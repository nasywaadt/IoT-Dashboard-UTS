// FRONT END
import React, { useEffect, useState } from "react";
import { Thermometer, Droplets, Sun, Power, Activity, Clock, TrendingUp, TrendingDown, BarChart3, Table, ChevronLeft, ChevronRight} from "lucide-react";
import "./SensorDashboard.css";

export default function SensorDashboard() {
  const [data, setData] = useState(null);
  const [stats, setStats] = useState(null);
  const [allData, setAllData] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [relayLoading, setRelayLoading] = useState(false);
  const [showTable, setShowTable] = useState(false);

  const fetchLatestData = async () => {
    try {
      const res = await fetch("http://localhost:3000/api/latest");
      const jsonData = await res.json();
      setData(jsonData);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching data:", error);
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch("http://localhost:3000/api/stats");
      const jsonData = await res.json();
      setStats(jsonData);
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

    const fetchAllData = async (page = 1) => {
    try {
      const res = await fetch(`http://localhost:3000/api/all?page=${page}&limit=${pagination.limit}`);
      const jsonData = await res.json();
      setAllData(jsonData.data);
      setPagination(jsonData.pagination);
    } catch (error) {
      console.error("Error fetching all data:", error);
    }
  };

  const handleRelay = async (status) => {
    try {
      setRelayLoading(true);
      await fetch("http://localhost:3000/api/relay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      setTimeout(fetchLatestData, 1000);
    } catch (error) {
      console.error("Error controlling relay:", error);
    } finally {
      setRelayLoading(false);
    }
  };

  useEffect(() => {
    fetchLatestData();
    fetchStats();
    fetchAllData();
    const interval = setInterval(() => {
      fetchLatestData();
      fetchStats();
      if (showTable) fetchAllData(pagination.page);
    }, 3000);
    return () => clearInterval(interval);
  }, [showTable, pagination.page]);


  const SensorCard = ({ icon: Icon, title, value, unit, color }) => (
    <div className="sensor-card">
      <div className="sensor-card-header">
        <div className={`sensor-icon ${color}`}>
          <Icon size={24} />
        </div>
        <div className="live-indicator">
          <div className="dot"></div>
          <span>Live</span>
        </div>
      </div>
      <h3>{title}</h3>
      <div className="sensor-value">
        <span className="value">{value}</span>
        <span className="unit">{unit}</span>
      </div>
    </div>
  );

  const getMonthName = (monthNumber) => {
    const monthNames = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    return monthNames[monthNumber - 1] || '';
  };

  const StatCard = ({ title, max, min, avg, unit, color, month, year}) => (
    <div className="stat-card">
      <div className="stat-header">
        <h4>{title}</h4>
        <div className={`stat-badge ${color}`}>
          {month && year ? `${getMonthName(month)} ${year}` : 'All Time'}
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat-item">
          <div className="stat-icon red">
            <TrendingUp size={16} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Max</span>
            <span className="stat-value">{max}{unit}</span>
          </div>
        </div>
        <div className="stat-item">
          <div className="stat-icon blue">
            <TrendingDown size={16} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Min</span>
            <span className="stat-value">{min}{unit}</span>
          </div>
        </div>
        <div className="stat-item">
          <div className="stat-icon green">
            <BarChart3 size={16} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Avg</span>
            <span className="stat-value">{avg}{unit}</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="dashboard">
      <div className="header">
        <div className="header-left">
          <h1>
            <Activity size={32} /> IoT Sensor Dashboard
          </h1>
          <p>Monitoring real-time sensor data</p>
        </div>
        {data && (
          <div className="header-right">
            <Clock size={20} />
            <div>
              <div className="update-label">Last Update</div>
              <div className="update-time">
                {new Date(data.created_at).toLocaleTimeString("id-ID")}
              </div>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading sensor data...</p>
        </div>
      ) : data ? (
        <>
          <div className="grid">
            <SensorCard
              icon={Thermometer}
              title="Temperature"
              value={data.temperature}
              unit="°C"
              color="red"
            />
            <SensorCard
              icon={Droplets}
              title="Humidity"
              value={data.humidity}
              unit="%"
              color="blue"
            />
            <SensorCard
              icon={Sun}
              title="Light Intensity"
              value={data.lux}
              unit="lx"
              color="yellow"
            />

            <div className="sensor-card relay-card">
              <div className="sensor-card-header">
                <div className={`sensor-icon ${data.relay === 1 ? "green" : "gray"}`}>
                  <Power size={24} />
                </div>
                <div className={`relay-status ${data.relay === 1 ? "on" : "off"}`}>
                  {data.relay === 1 ? "ON" : "OFF"}
                </div>
              </div>
              <h3>Relay Control</h3>
              <div className="sensor-value">
                <div
                  className={`relay-dot ${data.relay === 1 ? "green" : "gray"}`}
                ></div>
                <span className="value">
                  {data.relay === 1 ? "Active" : "Inactive"}
                </span>
              </div>

              <div className="relay-buttons">
                <button
                  disabled={relayLoading}
                  onClick={() => handleRelay(1)}
                  className="btn on-btn"
                >
                  Turn ON
                </button>
                <button
                  disabled={relayLoading}
                  onClick={() => handleRelay(0)}
                  className="btn off-btn"
                >
                  Turn OFF
                </button>
              </div>
            </div>
          </div>

          {/* Statistics Section */}
          {stats && stats.length > 0 && (
            <div className="stats-section">
              <h2 className="stats-title">
                <BarChart3 size={24} />
                Statistics by Month
              </h2>
              
              {stats.map((stat, index) => (
                <div key={index} className="stats-month-group">
                  <div className="stats-grid">
                    <StatCard
                      title="Temperature"
                      max={parseFloat(stat.suhumax)?.toFixed(1) || '-'}
                      min={parseFloat(stat.suhumin)?.toFixed(1) || '-'}
                      avg={parseFloat(stat.suhurata)?.toFixed(1) || '-'}
                      unit="°C"
                      color="red"
                      month={stat.month} // <-- Kirim properti bulan
                      year={stat.year}   // <-- Kirim properti tahun
                    />
                    <StatCard
                      title="Humidity"
                      max={parseFloat(stat.humidmax)?.toFixed(1) || '-'}
                      min={parseFloat(stat.humidmin)?.toFixed(1) || '-'}
                      avg={parseFloat(stat.humidrata)?.toFixed(1) || '-'}
                      unit="%"
                      color="blue"
                      month={stat.month} // <-- Kirim properti bulan
                      year={stat.year}   // <-- Kirim properti tahun
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Data Table Section */}
          <div className="table-section">
            <div className="table-header">
              <h2 className="table-title">
                <Table size={24} />
                All Sensor Data
              </h2>
              <button 
                className="toggle-table-btn"
                onClick={() => setShowTable(!showTable)}
              >
                {showTable ? 'Hide Table' : 'Show Table'}
              </button>
            </div>

            {showTable && (
              <div className="table-container">
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Temperature (°C)</th>
                        <th>Humidity (%)</th>
                        <th>Light (lx)</th>
                        <th>Relay</th>
                        <th>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allData.map((row) => (
                        <tr key={row.id}>
                          <td>{row.id}</td>
                          <td>
                            <span className="temp-value">{row.temperature}</span>
                          </td>
                          <td>
                            <span className="humid-value">{row.humidity}</span>
                          </td>
                          <td>{row.lux}</td>
                          <td>
                            <span className={`relay-badge ${row.relay === 1 ? 'on' : 'off'}`}>
                              {row.relay === 1 ? 'ON' : 'OFF'}
                            </span>
                          </td>
                          <td>
                            {new Date(row.created_at).toLocaleString('id-ID')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="pagination">
                  <button
                    className="page-btn"
                    onClick={() => fetchAllData(pagination.page - 1)}
                    disabled={pagination.page === 1}
                  >
                    <ChevronLeft size={18} />
                    Previous
                  </button>
                  
                  <span className="page-info">
                    Page {pagination.page} of {pagination.totalPages} 
                    <span className="total-records">({pagination.total} records)</span>
                  </span>
                  
                  <button
                    className="page-btn"
                    onClick={() => fetchAllData(pagination.page + 1)}
                    disabled={pagination.page === pagination.totalPages}
                  >
                    Next
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>


          <div className="status-bar">
            <div className="status-left">
              <div className="dot green"></div>
              <span>System Status: Operational</span>
            </div>
            <div className="status-right">Auto-refresh every 3 seconds</div>
          </div>
        </>
      ) : (
        <div className="error-box">
          <p>Failed to load sensor data</p>
          <span>Please check your connection</span>
        </div>
      )}
    </div>
  );
}