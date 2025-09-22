import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import axios from 'axios';
import cors from 'cors';

const app = express();
app.use(cors()); // Enable CORS to allow requests from your frontend

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const nodemcuClients = new Map(); // Stores hardware clients by their ID
const browserClients = new Set();  // Stores all connected UI clients
const PYTHON_API_URL = 'http://127.0.0.1:5000/predict/anomaly';

/**
 * Handles incoming WebSocket connections.
 */
wss.on('connection', (ws) => {
  console.log('🔌 New client connected.');

  ws.on('error', console.error);

  ws.on('message', async (msg) => {
    const message = msg.toString();

    // Handle Hardware Registration (e.g., "NODEMCU:AGrid-Sim-01")
    if (message.startsWith('NODEMCU:')) {
      const id = message.split(':')[1].trim();
      ws.isNodeMCU = true;
      ws.nodeMCUId = id; // Store the ID on the connection object
      nodemcuClients.set(id, ws);
      console.log(`✅ Hardware device connected: ${id}`);
      broadcastDeviceList(); // Notify all UIs about the new device
      return;
    }

    // Handle Frontend UI Registration
    if (message === 'BROWSER') {
      ws.isBrowser = true;
      browserClients.add(ws);
      console.log('✅ Frontend UI connected.');
      broadcastDeviceList(); // Send the current device list to the new UI
      return;
    }

    // If the message is from a hardware device, it's sensor data
    if (ws.isNodeMCU) {
      try {
        const sensorData = JSON.parse(message);
        let aiResponse = { system_status: 'unknown', explanation: 'AI server offline.' };
        
        try {
          // Call the Python AI server for analysis
          console.log(`Querying AI server with data from ${ws.nodeMCUId}...`);
          const response = await axios.post(PYTHON_API_URL, sensorData);
          aiResponse = response.data;
        } catch (err) {
          console.error("⚠️ AI server error:", err.message);
        }
        
        // Broadcast the sensor data AND the AI analysis to all frontend clients
        broadcastToFrontends({
          type: 'sensor_data',
          payload: { ...sensorData, ...aiResponse }
        });

      } catch (e) {
        // This handles cases where hardware might send a simple string command response
        console.log(`Received non-JSON message from hardware: ${message}`);
      }
    } else if (ws.isBrowser) {
      // If the message is from a browser, forward it as a command to all hardware
      console.log(`Forwarding command from UI to all hardware: "${message}"`);
      for (const nodemcu of nodemcuClients.values()) {
        nodemcu.send(message);
      }
    }
  });

  ws.on('close', () => {
    // More efficient disconnect handling
    if (ws.isNodeMCU) {
      nodemcuClients.delete(ws.nodeMCUId);
      console.log(`❌ Hardware device disconnected: ${ws.nodeMCUId}`);
    } else if (ws.isBrowser) {
      browserClients.delete(ws);
      console.log('❌ Frontend UI disconnected.');
    }
    broadcastDeviceList(); // Update the UI that a device has gone offline
  });
});

/**
 * Sends the current list of connected hardware to all frontend UIs.
 */
function broadcastDeviceList() {
    const hardwareList = [];
    nodemcuClients.forEach((_, deviceId) => {
        hardwareList.push({ deviceId: deviceId, status: 'approved' });
    });
    broadcastToFrontends({ type: 'hardware_list_update', payload: hardwareList });
}

/**
 * Sends a structured message to all connected frontend UIs.
 */
function broadcastToFrontends(message) {
    const stringMessage = JSON.stringify(message);
    browserClients.forEach((browser) => {
        if (browser.readyState === 1) { // WebSocket.OPEN
            browser.send(stringMessage);
        }
    });
}

const PORT = 8080;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Backend server running and listening on port ${PORT}`);
});