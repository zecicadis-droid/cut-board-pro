import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Folders, Home, Download } from 'lucide-react';

interface TabItem {
  icon: React.ReactNode;
  label: string;
  path: string;
}

export function BottomTabBar() {
  const navigate = useNavigate();
  const location = useLocation();

  const tabs: TabItem[] = [
    { icon: <Home className="w-6 h-6" />, label: 'Početna', path: '/' },
    { icon: <Folders className="w-6 h-6" />, label: 'Projekti', path: '/projects' },
    { icon: <Download className="w-6 h-6" />, label: 'Preuzmi', path: '/install' },
  ];

  return (
    <nav className="tab-bar-elevated">
      <div className="max-w-lg mx-auto flex items-center justify-around py-2">
        {tabs.map((tab) => {
          const isActive = location.pathname === tab.path;
          return (
            <Button variant="ghost"
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className={`tab-item ${isActive ? 'active' : ''}`}
            >
              <span className={isActive ? 'text-primary' : 'text-muted-foreground'}>
                {tab.icon}
              </span>
              <span className={`text-xs font-medium ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
                {tab.label}
              </span>
            </Button>
          );
        })}
      </div>
    </nav>
  );
}