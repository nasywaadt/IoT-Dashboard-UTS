require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const mqtt = require('mqtt');
const db = require('./db/db');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// MQTT Connect
const client = mqtt.connect(process.env.MQTT_BROKER);

client.on('connect', () => {
  console.log('✅ Connected to MQTT Broker');
  client.subscribe('sensors/data/nasywa');
});

// Receive MQTT Data & Save to MySQL
client.on('message', (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    const { temp, humidity, lux, relay } = data;

    const sql = `INSERT INTO sensor_data (temperature, humidity, lux, relay)
                 VALUES (?, ?, ?, ?)`;
    db.query(sql, [temp, humidity, lux, relay], (err) => {
      if (err) return console.error('❌ DB Error:', err);
      console.log('📩 Data saved:', data);
    });

  } catch (e) {
    console.error('❌ Invalid JSON:', e);
  }
});

// ✅ API: Get latest data
app.get('/api/latest', (req, res) => {
  const sql = `SELECT * FROM sensor_data ORDER BY created_at DESC LIMIT 1`;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json(result[0] || {});
  });
});

// Endpoint kirim perintah relay ON/OFF
app.post('/api/relay', async (req, res) => {
  const { status } = req.body; // 1 = ON, 0 = OFF
  try {
    const mqtt = require('mqtt');
    const client = mqtt.connect('mqtt://broker.mqtt-dashboard.com');

    client.on('connect', () => {
      console.log('📡 Connected to MQTT broker');
      client.publish('sensors/relay/nasywa', status === 1 ? '1' : '0');
      console.log(`🛰️ Relay command sent: ${status}`);
      client.end();
    });

    res.json({ success: true, status });
  } catch (error) {
    console.error('Error sending relay command:', error);
    res.status(500).json({ success: false });
  }
});

// ✅ API: Get history
app.get('/api/history', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const sql = `SELECT * FROM sensor_data ORDER BY created_at DESC LIMIT ?`;

  db.query(sql, [limit], (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json(result.reverse()); // oldest → newest
  });
});

// ✅ API: Get statistics (max, min, avg)
app.get('/api/stats', (req, res) => {
  const sql = `
    SELECT 
      MAX(temperature) as max_temp,
      MIN(temperature) as min_temp,
      AVG(temperature) as avg_temp,
      MAX(humidity) as max_humidity,
      MIN(humidity) as min_humidity,
      AVG(humidity) as avg_humidity
    FROM sensor_data
    WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json({ error: err });
    res.json(result[0] || {});
  });
});

app.listen(3000, () => console.log('🚀 Server running on port 3000'));
