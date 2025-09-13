import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { 
  Globe, 
  LayoutDashboard, 
  FileText, 
  Upload, 
  Users, 
  Bell, 
  ChevronDown 
} from "lucide-react";
import { useWebSocket } from "@/hooks/use-websocket";

interface NavbarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function Navbar({ activeTab, onTabChange }: NavbarProps) {
  const { user, logoutMutation } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const { notifications } = useWebSocket();

  if (!user) return null;

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "resolutions", label: "Resolutions", icon: FileText },
    { id: "submissions", label: "Submissions", icon: Upload, roles: ["delegate"] },
    { id: "committees", label: "Committees", icon: Users, roles: ["admin", "chair"] },
  ];

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map(word => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <nav className="bg-card border-b border-border shadow-sm sticky top-0 z-50">
      <div className="max-w-full px-6 py-4">
        <div className="flex justify-between items-center">
          {/* Left: Logo and Title */}
          <div className="flex items-center space-x-4">
            <Globe className="w-8 h-8 text-primary" />
            <h1 className="text-xl font-bold text-foreground">MUNTech Platform</h1>
            {user.committeeId && (
              <Badge variant="secondary" data-testid="text-committee">
                Committee Member
              </Badge>
            )}
          </div>

          {/* Center: Navigation Links */}
          <div className="hidden md:flex space-x-6">
            {navItems.map((item) => {
              // Hide items based on role restrictions
              if (item.roles && !item.roles.includes(user.role)) {
                return null;
              }

              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <Button
                  key={item.id}
                  variant="ghost"
                  className={`flex items-center space-x-2 px-3 py-2 text-sm font-medium transition-colors border-b-2 ${
                    isActive 
                      ? "border-primary text-foreground" 
                      : "border-transparent text-muted-foreground hover:text-primary"
                  }`}
                  onClick={() => onTabChange(item.id)}
                  data-testid={`nav-${item.id}`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Button>
              );
            })}
          </div>

          {/* Right: User Menu and Notifications */}
          <div className="flex items-center space-x-4">
            {/* Notifications */}
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowNotifications(!showNotifications)}
                data-testid="button-notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <Badge 
                    className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center text-xs bg-destructive"
                    data-testid="notification-badge"
                  >
                    {unreadCount}
                  </Badge>
                )}
              </Button>

              {/* Notifications Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 top-12 w-80 bg-card border border-border rounded-lg shadow-lg z-50">
                  <div className="p-4 border-b border-border">
                    <h3 className="font-semibold text-foreground">Notifications</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-muted-foreground">
                        No notifications
                      </div>
                    ) : (
                      notifications.slice(0, 5).map((notification, index) => (
                        <div 
                          key={index}
                          className="p-3 border-b border-border hover:bg-accent transition-colors cursor-pointer"
                          data-testid={`notification-item-${index}`}
                        >
                          <div className="flex items-start space-x-3">
                            <div className={`h-2 w-2 rounded-full mt-2 flex-shrink-0 ${
                              notification.read ? "bg-muted" : "bg-primary"
                            }`} />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-foreground">{notification.message}</p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {notification.timestamp}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  {notifications.length > 0 && (
                    <div className="p-3 text-center">
                      <Button variant="ghost" size="sm">
                        View all notifications
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* User Profile */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center space-x-2" data-testid="user-menu">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      {getInitials(user.username)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden sm:block text-left">
                    <p className="text-sm font-medium text-foreground" data-testid="text-username">
                      {user.username}
                    </p>
                    <p className="text-xs text-muted-foreground capitalize" data-testid="text-role">
                      {user.role}
                    </p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => logoutMutation.mutate()} data-testid="button-logout">
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </nav>
  );
}
