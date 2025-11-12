// FRONT END
import React, { useEffect, useState } from "react";
import { Thermometer, Droplets, Sun, Power, Activity, Clock, TrendingUp, TrendingDown, BarChart3, Table, ChevronLeft, ChevronRight} from "lucide-react";
import "./SensorDashboard.css";

export default function SensorDashboard() {
  const [data, setData] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [relayLoading, setRelayLoading] = useState(false);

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
    const interval = setInterval(() => {
      fetchLatestData();
      fetchStats();
    }, 3000);
    return () => clearInterval(interval);
  }, []);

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