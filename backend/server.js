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

// ✅ API: Get all data with pagination
app.get('/api/all', (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  // Get total count
  const countSql = 'SELECT COUNT(*) as total FROM sensor_data';
  
  db.query(countSql, (err, countResult) => {
    if (err) return res.status(500).json({ error: err });
    
    const total = countResult[0].total;
    
    // Get paginated data
    const sql = `
      SELECT * FROM sensor_data 
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `;
    
    db.query(sql, [limit, offset], (err, result) => {
      if (err) return res.status(500).json({ error: err });
      res.json({
        data: result,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    });
  });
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

// ✅ API: Get statistics - format exact
app.get('/api/stats', (req, res) => {
  const sql = `
    SELECT 
      MAX(temperature) as suhumax,
      MIN(temperature) as suhumin,
      AVG(temperature) as suhurata,
      MAX(humidity) as humidmax,
      MIN(humidity) as humidmin,
      AVG(humidity) as humidrata,
      MONTH(created_at) as month,
      YEAR(created_at) as year
    FROM sensor_data
    GROUP BY YEAR(created_at), MONTH(created_at)
    ORDER BY year DESC, month DESC
  `;

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err });
    
    // Untuk setiap bulan, ambil data dengan temperature & humidity maksimal
    const promises = results.map(row => {
      return new Promise((resolve, reject) => {
        const detailSql = `
          SELECT id, temperature as suhu, humidity as humid, lux as kecerahan, created_at as timestamp
          FROM sensor_data
          WHERE MONTH(created_at) = ? 
            AND YEAR(created_at) = ?
            AND temperature = (
              SELECT MAX(temperature) FROM sensor_data 
              WHERE MONTH(created_at) = ? AND YEAR(created_at) = ?
            )
            AND humidity = (
              SELECT MAX(humidity) FROM sensor_data 
              WHERE MONTH(created_at) = ? AND YEAR(created_at) = ?
            )
          ORDER BY created_at DESC
          LIMIT 1
        `;
        
        db.query(detailSql, [row.month, row.year, row.month, row.year, row.month, row.year], (err2, detail) => {
          if (err2) return reject(err2);
          
          const record = detail.length > 0 ? detail[0] : null;
          
          resolve({
            suhumax: row.suhumax,
            suhumin: row.suhumin,
            suhurata: parseFloat(row.suhurata).toFixed(2),
            humidmax : row.humidmax,
            humidmin: row.humidmin,
            humidrata: parseFloat(row.humidrata).toFixed(2),
            nilai_suhu_max_humid_max: record ? [{
              idx: record.id,
              suhu: record.suhu,
              humid: record.humid,
              kecerahan: record.kecerahan,
              timestamp: record.timestamp
            }] : [],
            month_year: {
              month: row.month,
              year: row.year
            }
          });
        });
      });
    });
    
    Promise.all(promises)
      .then(formatted => res.json(formatted))
      .catch(error => res.status(500).json({ error: error }));
  });
});

app.listen(3000, () => console.log('🚀 Server running on port 3000'));
