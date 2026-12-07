import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Navigation, RefreshCw, Clock } from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { format } from "date-fns";

export default function LiveTracking() {
  const [user, setUser] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    };
    fetchUser();
  }, []);

  const { data: activeBookings, isLoading, refetch } = useQuery({
    queryKey: ['active-bookings', user?.id],
    queryFn: async () => {
      if (user?.user_type === "farmer") {
        return base44.entities.Booking.filter({ 
          farmer_id: user?.id,
          status: "active"
        }, '-created_date');
      } else {
        return base44.entities.Booking.filter({ 
          owner_id: user?.id,
          status: "active"
        }, '-created_date');
      }
    },
    initialData: [],
    enabled: !!user,
    refetchInterval: 30000, // Auto-refresh every 30 seconds
  });

  const { data: equipment } = useQuery({
    queryKey: ['equipment-locations', activeBookings],
    queryFn: async () => {
      const equipmentIds = activeBookings.map(b => b.equipment_id);
      if (equipmentIds.length === 0) return [];
      
      const equipmentList = await base44.entities.Equipment.list();
      return equipmentList.filter(e => equipmentIds.includes(e.id));
    },
    initialData: [],
    enabled: activeBookings.length > 0,
  });

  const openInGoogleMaps = (lat, lng) => {
    window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank');
  };

  const handleRefresh = () => {
    refetch();
  };

  // Get center position for map
  const getMapCenter = () => {
    if (selectedBooking && equipment.length > 0) {
      const eq = equipment.find(e => e.id === selectedBooking.equipment_id);
      if (eq?.latitude && eq?.longitude) {
        return [eq.latitude, eq.longitude];
      }
    }
    if (equipment.length > 0 && equipment[0]?.latitude && equipment[0]?.longitude) {
      return [equipment[0].latitude, equipment[0].longitude];
    }
    return [16.5062, 80.6480]; // Default to Guntur
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-green-900 mb-2">
              Live Equipment Tracking
            </h1>
            <p className="text-gray-600 text-lg">
              Monitor equipment location in real-time
            </p>
          </div>
          <Button
            onClick={handleRefresh}
            variant="outline"
            className="gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading tracking data...</p>
          </div>
        ) : activeBookings.length === 0 ? (
          <Card className="shadow-lg border-0">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <MapPin className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-700 mb-2">
                No Active Rentals
              </h3>
              <p className="text-gray-500">
                {user?.user_type === "farmer" 
                  ? "You don't have any active equipment rentals to track"
                  : "None of your equipment is currently rented out"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Active Bookings List */}
            <div className="lg:col-span-1 space-y-4">
              <h3 className="text-xl font-bold text-gray-900 mb-4">
                Active Rentals ({activeBookings.length})
              </h3>
              {activeBookings.map((booking) => {
                const eq = equipment.find(e => e.id === booking.equipment_id);
                return (
                  <Card
                    key={booking.id}
                    className={`cursor-pointer transition-all duration-300 ${
                      selectedBooking?.id === booking.id
                        ? "border-2 border-green-500 shadow-lg"
                        : "hover:shadow-md"
                    }`}
                    onClick={() => setSelectedBooking(booking)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-bold text-gray-900">
                            {booking.equipment_name}
                          </h4>
                          <p className="text-sm text-gray-600">
                            {user?.user_type === "farmer" 
                              ? `Rented from: ${eq?.owner_name || "Owner"}`
                              : `Rented by: ${booking.farmer_name}`}
                          </p>
                        </div>
                        <Badge className="bg-green-100 text-green-800">
                          Active
                        </Badge>
                      </div>
                      
                      {eq?.latitude && eq?.longitude ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <MapPin className="w-4 h-4 text-green-600" />
                            <span className="truncate">{eq.location}</span>
                          </div>
                          <Button
                            onClick={(e) => {
                              e.stopPropagation();
                              openInGoogleMaps(eq.latitude, eq.longitude);
                            }}
                            variant="outline"
                            size="sm"
                            className="w-full gap-2"
                          >
                            <Navigation className="w-4 h-4" />
                            Navigate
                          </Button>
                        </div>
                      ) : (
                        <p className="text-sm text-amber-600">
                          Location not available
                        </p>
                      )}
                      
                      <div className="mt-3 pt-3 border-t flex items-center gap-2 text-xs text-gray-500">
                        <Clock className="w-3 h-3" />
                        Until {format(new Date(booking.end_date), "MMM d, yyyy")}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Map View */}
            <div className="lg:col-span-2">
              <Card className="shadow-lg border-0 overflow-hidden h-full">
                <CardHeader className="bg-gradient-to-r from-green-600 to-green-700 text-white">
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="w-5 h-5" />
                    Equipment Locations
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div style={{ height: "600px" }}>
                    <MapContainer
                      center={getMapCenter()}
                      zoom={13}
                      style={{ height: "100%", width: "100%" }}
                      key={`${getMapCenter()[0]}-${getMapCenter()[1]}`}
                    >
                      <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      {equipment.map((eq) => {
                        if (!eq.latitude || !eq.longitude) return null;
                        const booking = activeBookings.find(b => b.equipment_id === eq.id);
                        return (
                          <Marker
                            key={eq.id}
                            position={[eq.latitude, eq.longitude]}
                          >
                            <Popup>
                              <div className="p-2">
                                <h4 className="font-bold text-gray-900 mb-1">
                                  {eq.name}
                                </h4>
                                <p className="text-sm text-gray-600 mb-2">
                                  {eq.location}
                                </p>
                                {booking && (
                                  <div className="text-xs text-gray-500">
                                    {user?.user_type === "farmer" 
                                      ? `Rented from: ${eq.owner_name}`
                                      : `Rented by: ${booking.farmer_name}`}
                                  </div>
                                )}
                                <Button
                                  size="sm"
                                  className="w-full mt-2 bg-green-600 hover:bg-green-700"
                                  onClick={() => openInGoogleMaps(eq.latitude, eq.longitude)}
                                >
                                  <Navigation className="w-3 h-3 mr-1" />
                                  Navigate
                                </Button>
                              </div>
                            </Popup>
                          </Marker>
                        );
                      })}
                    </MapContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}