"use client"

import { useEffect, useState } from "react";
import { useDashboardStore } from "@/lib/store";
import { useSocket } from "@/hooks/useSocket"; // CORRECTED: Import path now uses the correct '@/' alias

import { DashboardHeader } from "@/components/dashboard-header";
import { SensorDataCard } from "@/components/sensor-data-card";
import { MLAdviceCard } from "@/components/ml-advice-card";
import { WeatherPredictionCard } from "@/components/weather-prediction-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";

export default function DashboardPage() {
  // CORRECTED: The TypeScript syntax for the type is now <WebSocket | null>
  const [socket, setSocket] = useState<WebSocket | null>(null);

  // Subscribe to the central store to get all live data
  const {
    latestSensorData,
    dataHistory,
    weeklyEnergy,
    mlRecommendations,
    weatherPrediction
  } = useDashboardStore();
  
  useEffect(() => {
    const ws = new WebSocket(`ws://${window.location.host}`);
    setSocket(ws);
    
    return () => {
      ws.close();
    };
  }, []);

  useSocket(socket);

  // Transform the live sensor data object into an array for easy mapping
  const sensorCardsData = [
    { title: "Voltage", value: latestSensorData.voltage?.toFixed(1) || "N/A", unit: "V", status: "normal" as const, trend: "stable" as const },
    { title: "Current", value: latestSensorData.current?.toFixed(1) || "N/A", unit: "A", status: "normal" as const, trend: "up" as const },
    { title: "Power", value: latestSensorData.power?.toFixed(2) || "N/A", unit: "kW", status: "normal" as const, trend: "up" as const },
    { title: "Energy", value: latestSensorData.energy?.toFixed(1) || "N/A", unit: "kWh", status: "normal" as const, trend: "up" as const },
    { title: "Power Factor", value: latestSensorData.powerFactor?.toFixed(2) || "N/A", unit: "", status: "normal" as const, trend: "stable" as const },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <DashboardHeader />

      <main className="flex-1 p-6 space-y-6">
        {/* Real-time Sensor Data */}
        <section>
          <h2 className="text-2xl font-bold text-foreground mb-4">Real-time Sensor Data</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {sensorCardsData.map((sensor, index) => (
              <SensorDataCard key={index} {...sensor} />
            ))}
          </div>
        </section>

        {/* Reports Section */}
        <section>
          <h2 className="text-2xl font-bold text-foreground mb-4">Reports & Analytics</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle>Power Generation (Real-time)</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={dataHistory}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis domain={['auto', 'auto']} />
                    <Tooltip />
                    <Line type="monotone" dataKey="power" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Energy Generation (Weekly)</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={weeklyEnergy}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="period" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="daily" fill="hsl(var(--primary))" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* AI Recommendations and Weather */}
        <section>
          <h2 className="text-2xl font-bold text-foreground mb-4">Insights & Predictions</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <MLAdviceCard recommendations={mlRecommendations} />
            <WeatherPredictionCard
              temperature={weatherPrediction.temperature ?? 0}
              cloudCover={weatherPrediction.cloudCover ?? 0}
              windSpeed={weatherPrediction.windSpeed ?? 0}
              prediction={weatherPrediction.prediction ?? 'Awaiting data...'}
              efficiency={weatherPrediction.efficiency ?? 0}
            />          </div>
        </section>
      </main>
    </div>
  )
}