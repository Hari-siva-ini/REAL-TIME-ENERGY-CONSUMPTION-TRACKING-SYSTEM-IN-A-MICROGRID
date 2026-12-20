#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// WiFi credentials
const char* ssid = "Sivahari.Net";
const char* password = "h@ri1234";

// Backend API (FIXED IP ADDRESS)
const char* serverUrl = "http://192.168.43.26:5000/api/readings";

// Sensor pins (Load 1 and Load 2)
const int PIN_V1 = 34; // ZMPT101 for Load 1
const int PIN_I1 = 35; // CT for Load 1
const int PIN_V2 = 32; // ZMPT101 for Load 2
const int PIN_I2 = 33; // CT for Load 2

// Calibration constants (adjust these)
const float VOLTS_CAL = 230.0 / 1000.0; 
const float AMPS_CAL  = 5.0 / 1000.0;

float energy1_Wh = 0.0, energy2_Wh = 0.0;
unsigned long lastPost = 0;

void connectWiFi() {
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println(" ✅ Connected!");
}

int readADC(int pin) {
  int s = 0;
  for (int i = 0; i < 8; i++) s += analogRead(pin);
  return s / 8;
}

void setup() {
  Serial.begin(115200);
  connectWiFi();
}

void loop() {
  const int N = 200;
  float sumV1=0, sumI1=0, sumP1=0;
  float sumV2=0, sumI2=0, sumP2=0;

  int vOffset1 = readADC(PIN_V1);
  int iOffset1 = readADC(PIN_I1);
  int vOffset2 = readADC(PIN_V2);
  int iOffset2 = readADC(PIN_I2);

  unsigned long start = micros();
  for (int n=0; n<N; n++) {
    int rawV1 = analogRead(PIN_V1);
    int rawI1 = analogRead(PIN_I1);
    int rawV2 = analogRead(PIN_V2);
    int rawI2 = analogRead(PIN_I2);

    float v1 = (rawV1 - vOffset1) * VOLTS_CAL;
    float i1 = (rawI1 - iOffset1) * AMPS_CAL;
    float v2 = (rawV2 - vOffset2) * VOLTS_CAL;
    float i2 = (rawI2 - iOffset2) * AMPS_CAL;

    sumV1 += v1*v1; sumI1 += i1*i1; sumP1 += v1*i1;
    sumV2 += v2*v2; sumI2 += i2*i2; sumP2 += v2*i2;

    delayMicroseconds(1000); // ~1kHz
  }
  unsigned long duration = micros() - start;
  float seconds = duration / 1e6;

  float Vrms1 = sqrt(sumV1/N);
  float Irms1 = sqrt(sumI1/N);
  float P1 = sumP1/N;
  energy1_Wh += P1 * (seconds/3600.0);

  float Vrms2 = sqrt(sumV2/N);
  float Irms2 = sqrt(sumI2/N);
  float P2 = sumP2/N;
  energy2_Wh += P2 * (seconds/3600.0);

  // Send every 5s
  if (millis() - lastPost > 5000) {
    lastPost = millis();
    if (WiFi.status() == WL_CONNECTED) {
      Serial.printf("WiFi connected, IP: %s\n", WiFi.localIP().toString().c_str());
      
      HTTPClient http;
      http.begin(serverUrl);
      http.addHeader("Content-Type", "application/json");
      http.setTimeout(10000); // 10 second timeout

      StaticJsonDocument<400> doc;
      doc["deviceId"] = "ESP32_1";
      JsonArray loads = doc.createNestedArray("loads");

      JsonObject l1 = loads.createNestedObject();
      l1["loadId"] = 1;
      l1["voltage"] = Vrms1;
      l1["current"] = Irms1;
      l1["power"] = P1;
      l1["energy_wh"] = energy1_Wh;

      JsonObject l2 = loads.createNestedObject();
      l2["loadId"] = 2;
      l2["voltage"] = Vrms2;
      l2["current"] = Irms2;
      l2["power"] = P2;
      l2["energy_wh"] = energy2_Wh;

      String json;
      serializeJson(doc, json);
      
      Serial.printf("Sending to: %s\n", serverUrl);
      int httpResponseCode = http.POST(json);
      
      if (httpResponseCode > 0) {
        String response = http.getString();
        Serial.printf("✅ POST -> %d, Response: %s\n", httpResponseCode, response.c_str());
      } else {
        Serial.printf("❌ POST failed -> %d\n", httpResponseCode);
        Serial.printf("Error: %s\n", http.errorToString(httpResponseCode).c_str());
      }
      
      http.end();
    } else {
      Serial.println("❌ WiFi disconnected, reconnecting...");
      connectWiFi();
    }
  }
}