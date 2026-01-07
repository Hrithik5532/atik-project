import { useState, useEffect } from 'react';
import { Bell, User, LogOut } from 'lucide-react';
import { useAuth } from '@/App';
import axios from 'axios';
import { API } from '@/App';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

export const Header = () => {
  const { user, logout } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await axios.get(`${API}/notifications`);
      setNotifications(response.data);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      await axios.patch(`${API}/notifications/${notificationId}/read`);
      fetchNotifications();
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  return (
    <header className="h-16 bg-[#151921] border-b border-[#2A2F3A] flex items-center justify-between px-6" data-testid="header">
      <div className="flex-1"></div>
      <div className="flex items-center gap-4">
        <Popover>
          <PopoverTrigger asChild>
            <button className="relative p-2 rounded-md hover:bg-[#20242D] text-[#94A3B8] hover:text-white transition-colors" data-testid="notifications-button">
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-[#EF4444] rounded-full notification-dot" data-testid="notification-badge"></span>
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-80 bg-[#151921] border-[#2A2F3A] p-0" data-testid="notifications-panel">
            <div className="p-4 border-b border-[#2A2F3A]">
              <h3 className="font-semibold text-white">Notifications</h3>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-[#94A3B8] text-sm">No notifications</div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-4 border-b border-[#2A2F3A] cursor-pointer hover:bg-[#20242D] ${
                      !notif.read ? 'bg-[#20242D]/50' : ''
                    }`}
                    onClick={() => markAsRead(notif.id)}
                    data-testid={`notification-item-${notif.id}`}
                  >
                    <p className="text-sm font-medium text-white">{notif.title}</p>
                    <p className="text-xs text-[#94A3B8] mt-1">{notif.message}</p>
                  </div>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 p-2 rounded-md hover:bg-[#20242D] transition-colors" data-testid="user-menu">
              <div className="w-8 h-8 rounded-full bg-[#5E6AD2] flex items-center justify-center text-white text-sm font-medium">
                {user?.full_name?.charAt(0).toUpperCase()}
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56 bg-[#151921] border-[#2A2F3A]" data-testid="user-menu-dropdown">
            <div className="px-2 py-2 border-b border-[#2A2F3A]">
              <p className="text-sm font-medium text-white">{user?.full_name}</p>
              <p className="text-xs text-[#94A3B8]">{user?.email}</p>
              <span className="inline-block mt-1 px-2 py-0.5 bg-[#5E6AD2]/20 text-[#5E6AD2] text-xs rounded-full">
                {user?.role}
              </span>
            </div>
            <DropdownMenuItem
              onClick={logout}
              className="text-[#94A3B8] hover:text-white hover:bg-[#20242D] cursor-pointer"
              data-testid="logout-button"
            >
              <LogOut size={16} className="mr-2" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};

export default Header;