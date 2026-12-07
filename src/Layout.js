import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Tractor, Search, Lightbulb, Calendar, Package, LogOut, Menu, MapPin, Navigation } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [user, setUser] = React.useState(null);
  
  React.useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
      } catch (error) {
        console.log("User not logged in");
      }
    };
    fetchUser();
  }, []);

  const farmerNavItems = [
    {
      title: "Browse Equipment",
      url: createPageUrl("EquipmentCatalog"),
      icon: Search,
    },
    {
      title: "AI Crop Advisor",
      url: createPageUrl("CropAdvisor"),
      icon: Lightbulb,
    },
    {
      title: "My Bookings",
      url: createPageUrl("MyBookings"),
      icon: Calendar,
    },
    {
      title: "Live Tracking",
      url: createPageUrl("LiveTracking"),
      icon: Navigation,
    },
  ];

  const ownerNavItems = [
    {
      title: "My Equipment",
      url: createPageUrl("MyEquipment"),
      icon: Package,
    },
    {
      title: "Booking Requests",
      url: createPageUrl("BookingRequests"),
      icon: Calendar,
    },
    {
      title: "Update Location",
      url: createPageUrl("UpdateEquipmentLocation"),
      icon: MapPin,
    },
    {
      title: "Live Tracking",
      url: createPageUrl("LiveTracking"),
      icon: Navigation,
    },
    {
      title: "Browse All Equipment",
      url: createPageUrl("EquipmentCatalog"),
      icon: Search,
    },
  ];

  const navItems = user?.user_type === "owner" ? ownerNavItems : farmerNavItems;

  const handleLogout = () => {
    base44.auth.logout(createPageUrl("Landing"));
  };

  if (currentPageName === "Landing") {
    return <>{children}</>;
  }

  return (
    <SidebarProvider>
      <style>{`
        :root {
          --farm-green: #2d5016;
          --farm-light-green: #4a7c2c;
          --farm-earth: #8b6f47;
          --farm-wheat: #e8c468;
          --sidebar-background: #fafaf9;
        }
      `}</style>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-green-50 via-amber-50 to-green-50">
        <Sidebar className="border-r border-green-100">
          <SidebarHeader className="border-b border-green-100 p-6 bg-gradient-to-r from-green-700 to-green-600">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-lg">
                <Tractor className="w-6 h-6 text-green-700" />
              </div>
              <div>
                <h2 className="font-bold text-white text-lg">FarmRent</h2>
                <p className="text-xs text-green-100">Equipment Sharing</p>
              </div>
            </div>
          </SidebarHeader>
          
          <SidebarContent className="p-3">
            {user && (
              <div className="mb-4 p-4 bg-green-50 rounded-lg border border-green-200">
                <p className="text-sm font-medium text-green-900">{user.full_name}</p>
                <p className="text-xs text-green-600 capitalize">{user.user_type || "User"}</p>
                {user.location && (
                  <p className="text-xs text-green-500 mt-1">📍 {user.location}</p>
                )}
              </div>
            )}
            
            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-semibold text-green-700 uppercase tracking-wider px-2 py-2">
                Navigation
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton 
                        asChild 
                        className={`hover:bg-green-100 hover:text-green-800 transition-colors duration-200 rounded-lg mb-1 ${
                          location.pathname === item.url ? 'bg-green-100 text-green-800 font-medium' : ''
                        }`}
                      >
                        <Link to={item.url} className="flex items-center gap-3 px-3 py-2.5">
                          <item.icon className="w-5 h-5" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="border-t border-green-100 p-4">
            <Button
              variant="outline"
              className="w-full justify-start gap-2 text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </SidebarFooter>
        </Sidebar>

        <main className="flex-1 flex flex-col overflow-hidden">
          <header className="bg-white border-b border-green-100 px-6 py-4 md:hidden shadow-sm">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="hover:bg-green-50 p-2 rounded-lg transition-colors duration-200">
                <Menu className="w-5 h-5 text-green-700" />
              </SidebarTrigger>
              <h1 className="text-xl font-bold text-green-800">FarmRent</h1>
            </div>
          </header>

          <div className="flex-1 overflow-auto">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}