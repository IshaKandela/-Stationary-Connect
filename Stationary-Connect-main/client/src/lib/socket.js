import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

let socket = null;

export function getSocket() {
  if (!socket) socket = io(SOCKET_URL);
  return socket;
}

export function useSocketEvent(event, handler) {
  const [s] = useState(getSocket);
  useEffect(() => {
    s.on(event, handler);
    return () => s.off(event, handler);
  }, [s, event, handler]);
}
