// src/hooks/useSocket.ts
import { useEffect } from 'react';
import { useDashboardStore } from '@/lib/store';

export const useSocket = (socket: WebSocket | null) => {
  const { updateAllData } = useDashboardStore((state) => state.actions);

  useEffect(() => {
    if (!socket) return;
    
    socket.onopen = () => {
      console.log('✅ WebSocket connected to server');
      socket.send('BROWSER');
    };

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        
        // When any message comes in, update the entire store
        updateAllData(message.payload);

      } catch (e) {
        console.error("Failed to parse message from server:", event.data);
      }
    };
    
    socket.onerror = (error) => console.error('WebSocket error:', error);
    socket.onclose = () => console.log('❌ WebSocket disconnected');

  }, [socket, updateAllData]);
};