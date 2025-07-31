import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link, useLocation } from "wouter";
import { Shield, Crown, ChevronDown } from "lucide-react";

export default function Header() {
  const { user, isAuthenticated } = useAuth();
  const [location] = useLocation();

  const navigation = [
    { name: 'Dashboard', href: '/', current: location === '/' },
    { name: 'Reports', href: '/reports', current: location === '/reports' },
    { name: 'History', href: '/history', current: location === '/history' },
  ];

  const getInitials = (firstName?: string, lastName?: string) => {
    const first = firstName?.[0] || '';
    const last = lastName?.[0] || '';
    return first + last || 'U';
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center">
              <Shield className="text-primary text-2xl mr-3" />
              <Link href="/">
                <h1 className="text-xl font-bold text-gray-900 cursor-pointer">SiteCrackr</h1>
              </Link>
            </div>
            <nav className="hidden md:ml-8 md:flex md:space-x-8">
              {navigation.map((item) => (
                <Link key={item.name} href={item.href}>
                  <a className={`${
                    item.current 
                      ? 'text-primary border-b-2 border-primary' 
                      : 'text-gray-500 hover:text-gray-700'
                  } px-1 pt-1 pb-4 text-sm font-medium border-b-2 border-transparent`}>
                    {item.name}
                  </a>
                </Link>
              ))}
            </nav>
          </div>
          
          <div className="flex items-center space-x-4">
            <Button className="bg-primary hover:bg-primary/90">
              <Crown className="w-4 h-4 mr-2" />
              Upgrade to Pro
            </Button>
            
            {isAuthenticated && user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center space-x-3 text-sm">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={(user as any).profileImageUrl || undefined} />
                      <AvatarFallback>
                        {getInitials((user as any).firstName, (user as any).lastName)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-gray-700 font-medium">
                      {(user as any).firstName && (user as any).lastName 
                        ? `${(user as any).firstName} ${(user as any).lastName}`
                        : (user as any).email?.split('@')[0] || 'User'
                      }
                    </span>
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem>
                    Profile Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    Billing
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    Support
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => window.location.href = '/api/logout'}
                    className="text-red-600"
                  >
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) as React.ReactNode}
          </div>
        </div>
      </div>
    </header>
  );
}
