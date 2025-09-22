"use client"

import { useEffect, useState } from "react";
import { useDashboardStore } from "@/lib/store";
import { useSocket } from "@/hooks/useSocket";

import { DashboardHeader } from "@/components/dashboard-header";
import { SensorDataCard } from "@/components/sensor-data-card";
import { MLAdviceCard } from "@/components/ml-advice-card";
import { WeatherPredictionCard } from "@/components/weather-prediction-card"; // Assuming this component exists
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";

export default function DashboardPage() {
  const [socket, setSocket] = useState<WebSocket | null>(null);

  // Subscribe to the central store to get all live data
  const {
    latestSensorData,
    dataHistory,
    weeklyEnergy,
    mlRecommendations,
    weatherPrediction
  } = useDashboardStore();

  // This effect runs once to create and manage the WebSocket connection
  useEffect(() => {
    // Connect to the custom server running on the same port as the Next.js app
    const ws = new WebSocket(`ws://${window.location.host}`);
    setSocket(ws);
    
    // Cleanup function to close the connection when the page is left
    return () => {
      ws.close();
    };
  }, []); // The empty array ensures this effect runs only once

  // This custom hook attaches all the event listeners (onmessage, onopen, etc.)
  useSocket(socket);

  // Transform the live sensor data object into an array for easy mapping
  const sensorCardsData = [
    { title: "Voltage", value: latestSensorData.voltage ?? 0, unit: "V", status: "normal" as const, trend: "stable" as const },
    { title: "Current", value: latestSensorData.current ?? 0, unit: "A", status: "normal" as const, trend: "up" as const },
    { title: "Power", value: latestSensorData.power ?? 0, unit: "kW", status: "normal" as const, trend: "up" as const },
    { title: "Energy", value: latestSensorData.energy ?? 0, unit: "kWh", status: "normal" as const, trend: "up" as const },
    { title: "Power Factor", value: latestSensorData.powerFactor ?? 0, unit: "", status: "normal" as const, trend: "stable" as const },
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
            {/* Power Generation Chart - Now uses live dataHistory */}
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

            {/* Energy Generation Chart - Now uses live weeklyEnergy data */}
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

        {/* AI Recommendations and Weather - Now uses live data */}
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
            />
          </div>
        </section>
      </main>
    </div>
  )
}