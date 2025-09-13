import { useState, useEffect, useCallback } from "react";
import { useAuth } from "./use-auth";

interface Notification {
  type: string;
  message: string;
  timestamp: string;
  read: boolean;
  resolutionId?: string;
  submitterId?: string;
}

export function useWebSocket() {
  const { user } = useAuth();
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  const connect = useCallback(() => {
    if (!user) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      setIsConnected(true);
      setSocket(ws);
      
      // Authenticate the WebSocket connection
      ws.send(JSON.stringify({
        type: 'auth',
        userId: user.id,
      }));
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        // Create notification from WebSocket message
        const notification: Notification = {
          type: data.type,
          message: createNotificationMessage(data),
          timestamp: new Date().toLocaleString(),
          read: false,
          resolutionId: data.resolutionId,
          submitterId: data.submitterId,
        };
        
        // Only show notifications relevant to the user
        if (shouldShowNotification(data, user)) {
          setNotifications(prev => [notification, ...prev.slice(0, 49)]); // Keep last 50 notifications
        }
      } catch (error) {
        console.error('WebSocket message parsing error:', error);
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      setSocket(null);
      
      // Attempt to reconnect after 3 seconds
      setTimeout(() => {
        if (user) {
          connect();
        }
      }, 3000);
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    return ws;
  }, [user]);

  useEffect(() => {
    if (user) {
      const ws = connect();
      
      return () => {
        if (ws) {
          ws.close();
        }
      };
    } else {
      // Clear notifications when user logs out
      setNotifications([]);
      if (socket) {
        socket.close();
      }
    }
  }, [user, connect]);

  const createNotificationMessage = (data: any): string => {
    switch (data.type) {
      case 'new_submission':
        return `New resolution "${data.title}" submitted by ${data.submitter}`;
      case 'resolution_reviewed':
        return `Resolution "${data.title}" has been ${data.status} by ${data.reviewer}`;
      default:
        return 'New notification';
    }
  };

  const shouldShowNotification = (data: any, currentUser: any): boolean => {
    switch (data.type) {
      case 'new_submission':
        // Show to chairs and admins in the same committee
        return (currentUser.role === 'chair' && currentUser.committeeId === data.committee) ||
               currentUser.role === 'admin';
      
      case 'resolution_reviewed':
        // Show to the submitter or admins
        return currentUser.id === data.submitterId || currentUser.role === 'admin';
      
      default:
        return true;
    }
  };

  const markAsRead = (index: number) => {
    setNotifications(prev => 
      prev.map((notification, i) => 
        i === index ? { ...notification, read: true } : notification
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, read: true }))
    );
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  return {
    socket,
    isConnected,
    notifications,
    markAsRead,
    markAllAsRead,
    clearNotifications,
  };
}
