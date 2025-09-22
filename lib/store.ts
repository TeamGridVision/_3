// src/lib/store.ts
import { create } from 'zustand';

// Define the shape of all the data we'll be receiving
interface SensorData {
  voltage?: number;
  current?: number;
  power?: number;
  energy?: number;
  powerFactor?: number;
}
interface MLRecommendation {
  type: "success" | "warning" | "info";
  message: string;
}
interface WeatherPrediction {
  temperature?: number;
  cloudCover?: number;
  windSpeed?: number;
  prediction?: string;
  efficiency?: number;
}
type HistoryPoint = { time: string } & SensorData;
type EnergyPoint = { period: string, daily: number };

// Define the complete state of our dashboard
interface DashboardState {
  latestSensorData: SensorData;
  dataHistory: HistoryPoint[];
  weeklyEnergy: EnergyPoint[];
  mlRecommendations: MLRecommendation[];
  weatherPrediction: WeatherPrediction;
  actions: {
    updateAllData: (data: any) => void;
  }
}

const MAX_HISTORY_LENGTH = 100;

export const useDashboardStore = create<DashboardState>((set) => ({
  latestSensorData: {},
  dataHistory: [],
  weeklyEnergy: [],
  mlRecommendations: [],
  weatherPrediction: {},
  actions: {
    // A single action to update all data from one server message
    updateAllData: (data) => set((state) => {
      const newHistoryPoint: HistoryPoint = {
        ...data.latestSensorData,
        time: new Date().toLocaleTimeString(),
      };
      // Add the new point and keep the array from getting too long
      const updatedHistory = [...state.dataHistory, newHistoryPoint].slice(-MAX_HISTORY_LENGTH);

      return {
        latestSensorData: data.latestSensorData || state.latestSensorData,
        dataHistory: updatedHistory,
        weeklyEnergy: data.weeklyEnergy || state.weeklyEnergy,
        mlRecommendations: data.mlRecommendations || state.mlRecommendations,
        weatherPrediction: data.weatherPrediction || state.weatherPrediction,
      };
    }),
  }
}));