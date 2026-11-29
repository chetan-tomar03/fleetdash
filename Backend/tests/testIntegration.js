const http = require("http");
const { io } = require("socket.io-client");

async function runTests() {
  console.log("=== STARTING FLEETDASH END-TO-END INTEGRATION TEST ===");

  let sessionCookie = "";

  function request(method, path, body = null, headers = {}) {
    return new Promise((resolve, reject) => {
      const reqHeaders = {
        Accept: "application/json",
        ...headers,
      };
      if (sessionCookie) {
        reqHeaders["Cookie"] = sessionCookie;
      }
      if (body) {
        reqHeaders["Content-Type"] = "application/json";
      }

      const req = http.request(
        `http://localhost:5000${path}`,
        {
          method,
          headers: reqHeaders,
        },
        (res) => {
          let data = "";
          res.on("data", (chunk) => (data += chunk));
          res.on("end", () => {
            const setCookie = res.headers["set-cookie"];
            if (setCookie && setCookie.length > 0) {
              sessionCookie = setCookie[0].split(";")[0];
            }
            try {
              const json = data ? JSON.parse(data) : null;
              resolve({ status: res.statusCode, headers: res.headers, body: json });
            } catch (e) {
              resolve({ status: res.statusCode, headers: res.headers, body: data });
            }
          });
        }
      );
      req.on("error", reject);
      if (body) req.write(JSON.stringify(body));
      req.end();
    });
  }

  // 1. Health check
  console.log("\n1. Testing GET /api/health...");
  const health = await request("GET", "/api/health");
  console.log("Health:", health.status, health.body);
  if (health.status !== 200 || !health.body.ok) throw new Error("Health check failed");

  // 2. Unauthenticated /auth/me
  console.log("\n2. Testing GET /api/auth/me without session...");
  const unauth = await request("GET", "/api/auth/me");
  console.log("Unauthenticated me:", unauth.status, unauth.body);
  if (unauth.status !== 401 || unauth.body.error.code !== "UNAUTHENTICATED") {
    throw new Error("Expected 401 UNAUTHENTICATED");
  }

  // 3. Login as Admin
  console.log("\n3. Testing POST /api/auth/login as Admin...");
  const login = await request("POST", "/api/auth/login", {
    email: "admin@fleetdash.com",
    password: "admin123",
  });
  console.log("Admin Login:", login.status, login.body, "Cookie:", sessionCookie);
  if (login.status !== 200 || login.body.role !== "admin") throw new Error("Login failed");

  // 4. Authenticated /auth/me
  console.log("\n4. Testing GET /api/auth/me with session...");
  const me = await request("GET", "/api/auth/me");
  console.log("Authenticated me:", me.status, me.body);
  if (me.status !== 200 || me.body.role !== "admin") throw new Error("Auth me failed");

  // 5. Dashboard Summary
  console.log("\n5. Testing GET /api/dashboard/summary...");
  const summary = await request("GET", "/api/dashboard/summary");
  console.log("Dashboard Summary:", summary.status, {
    statsCount: summary.body.stats?.length,
    performance: summary.body.performance,
    recentVehiclesCount: summary.body.recentVehicles?.length,
    recentTripsCount: summary.body.recentTrips?.length,
  });
  if (summary.status !== 200 || summary.body.stats.length !== 4) {
    throw new Error("Dashboard summary failed");
  }

  // 6. List Geofences
  console.log("\n6. Testing GET /api/geofences...");
  const geofences = await request("GET", "/api/geofences");
  console.log("Geofences:", geofences.status, `Count: ${geofences.body.items?.length}`);
  if (geofences.status !== 200 || geofences.body.items.length < 5) {
    throw new Error("List geofences failed");
  }

  // 7. Create Geofence (Admin)
  console.log("\n7. Testing POST /api/geofences (Create Geofence)...");
  const newZoneInput = {
    name: "Seminar Demo Test Zone",
    rule: "stay-inside",
    severity: "warning",
    enabled: true,
    shape: {
      kind: "circle",
      center: { lat: 12.95, lng: 77.65 },
      radiusMeters: 2000,
    },
  };
  const createdZone = await request("POST", "/api/geofences", newZoneInput);
  console.log("Created Zone:", createdZone.status, createdZone.body);
  if (createdZone.status !== 201 || !createdZone.body.id) throw new Error("Create geofence failed");

  // 8. Update Geofence
  console.log("\n8. Testing PUT /api/geofences/:id...");
  const updatedZoneInput = {
    ...newZoneInput,
    name: "Seminar Demo Test Zone (Updated)",
    severity: "critical",
  };
  const updatedZone = await request("PUT", `/api/geofences/${createdZone.body.id}`, updatedZoneInput);
  console.log("Updated Zone:", updatedZone.status, updatedZone.body.name, updatedZone.body.severity);
  if (updatedZone.status !== 200 || updatedZone.body.name !== "Seminar Demo Test Zone (Updated)") {
    throw new Error("Update geofence failed");
  }

  // 9. Delete Geofence
  console.log("\n9. Testing DELETE /api/geofences/:id...");
  const deletedZone = await request("DELETE", `/api/geofences/${createdZone.body.id}`);
  console.log("Deleted Zone:", deletedZone.status);
  if (deletedZone.status !== 204) throw new Error("Delete geofence failed");

  // 10. List Alerts
  console.log("\n10. Testing GET /api/alerts...");
  const alerts = await request("GET", "/api/alerts?limit=10");
  console.log("Alerts:", alerts.status, `Count: ${alerts.body.items?.length}`);
  if (alerts.status !== 200 || alerts.body.items.length === 0) {
    throw new Error("List alerts failed");
  }
  const testAlert = alerts.body.items.find((a) => a.status === "active") || alerts.body.items[0];

  // 11. Acknowledge Alert
  console.log(`\n11. Testing POST /api/alerts/${testAlert.id}/acknowledge...`);
  const ack = await request("POST", `/api/alerts/${testAlert.id}/acknowledge`);
  console.log("Acknowledge Alert:", ack.status, ack.body?.status, ack.body?.acknowledgedBy);
  if (ack.status !== 200 && ack.status !== 409) throw new Error("Acknowledge alert failed");

  // 12. Resolve Alert
  console.log(`\n12. Testing POST /api/alerts/${testAlert.id}/resolve...`);
  const resAlert = await request("POST", `/api/alerts/${testAlert.id}/resolve`);
  console.log("Resolve Alert:", resAlert.status, resAlert.body?.status, resAlert.body?.resolvedBy);
  if (resAlert.status !== 200 && resAlert.status !== 409) throw new Error("Resolve alert failed");

  // 13. Test Socket.io telemetry frames and subscribe acknowledgement
  console.log("\n13. Testing Socket.io connection & subscription...");
  await new Promise((resolveSocket, rejectSocket) => {
    const socket = io("http://localhost:5000", {
      transports: ["websocket"],
      withCredentials: true,
    });

    let frameReceived = false;

    socket.on("connect", () => {
      console.log("Socket connected with id:", socket.id);
      socket.emit("subscribe", { channels: ["telemetry", "alerts", "geofences"] }, (ack) => {
        console.log("Subscribe ack received:", ack);
        if (!ack.ok) rejectSocket(new Error("Subscription was rejected"));
      });
    });

    socket.on("telemetry:frame", (frame) => {
      const buffer = Buffer.isBuffer(frame) ? frame : Buffer.from(frame);
      const recordSize = 16;
      const recordCount = buffer.byteLength / recordSize;
      console.log(`Received binary telemetry:frame! Size: ${buffer.byteLength} bytes (${recordCount} records)`);

      if (buffer.byteLength % 16 !== 0) {
        rejectSocket(new Error("Frame size is not a multiple of 16 bytes!"));
        return;
      }

      // Check record 0
      const id = buffer.readUInt32LE(0);
      const lat = buffer.readFloatLE(4);
      const lng = buffer.readFloatLE(8);
      const speed = buffer.readFloatLE(12);
      console.log(`Sample record 0 -> ID: ${id}, Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}, Speed: ${speed.toFixed(1)} km/h`);

      if (!frameReceived) {
        frameReceived = true;
        socket.disconnect();
        resolveSocket();
      }
    });

    socket.on("connect_error", (err) => {
      rejectSocket(err);
    });

    setTimeout(() => {
      if (!frameReceived) {
        socket.disconnect();
        rejectSocket(new Error("Timeout waiting for telemetry:frame"));
      }
    }, 8000);
  });

  console.log("\n=== ALL INTEGRATION TESTS PASSED SUCCESSFULLY! ===");
}

runTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
