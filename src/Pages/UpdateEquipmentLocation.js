import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Navigation, RefreshCw, CheckCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

import LocationPicker from "../components/owner/LocationPicker";

export default function UpdateEquipmentLocation() {
  const [user, setUser] = useState(null);
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    };
    fetchUser();
  }, []);

  const { data: myEquipment, isLoading } = useQuery({
    queryKey: ['my-equipment', user?.id],
    queryFn: () => base44.entities.Equipment.filter({ owner_id: user?.id }, '-created_date'),
    initialData: [],
    enabled: !!user,
  });

  const { data: activeBookings } = useQuery({
    queryKey: ['my-active-bookings', user?.id],
    queryFn: () => base44.entities.Booking.filter({ 
      owner_id: user?.id,
      status: "active"
    }),
    initialData: [],
    enabled: !!user,
  });

  const updateLocationMutation = useMutation({
    mutationFn: ({ id, locationData }) => 
      base44.entities.Equipment.update(id, locationData),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['my-equipment'] });
      setUpdateSuccess(variables.id);
      setTimeout(() => setUpdateSuccess(null), 3000);
    },
  });

  const handleLocationUpdate = (locationData) => {
    if (selectedEquipment) {
      updateLocationMutation.mutate({
        id: selectedEquipment.id,
        locationData: {
          latitude: locationData.lat,
          longitude: locationData.lng,
          location: locationData.address || `${locationData.lat.toFixed(4)}, ${locationData.lng.toFixed(4)}`,
        },
      });
      setShowLocationPicker(false);
      setSelectedEquipment(null);
    }
  };

  const handleGetCurrentLocation = (equipment) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          updateLocationMutation.mutate({
            id: equipment.id,
            locationData: {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              location: `${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`,
            },
          });
        },
        (error) => {
          console.error("Error getting location:", error);
        }
      );
    }
  };

  const isEquipmentRented = (equipmentId) => {
    return activeBookings.some(b => b.equipment_id === equipmentId);
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-green-900 mb-2">
            Update Equipment Location
          </h1>
          <p className="text-gray-600 text-lg">
            Keep your equipment location updated for renters to track
          </p>
        </div>

        {updateSuccess && (
          <Alert className="mb-6 border-green-200 bg-green-50">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <AlertDescription className="text-green-800">
              Location updated successfully! Renters can now see the new location.
            </AlertDescription>
          </Alert>
        )}

        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading equipment...</p>
          </div>
        ) : myEquipment.length === 0 ? (
          <Card className="shadow-lg border-0">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <MapPin className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-700 mb-2">
                No Equipment Listed
              </h3>
              <p className="text-gray-500">
                Add equipment first to update their locations
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {myEquipment.map((equipment) => {
              const isRented = isEquipmentRented(equipment.id);
              const isUpdating = updateLocationMutation.isPending && 
                              updateLocationMutation.variables?.id === equipment.id;
              const justUpdated = updateSuccess === equipment.id;

              return (
                <Card 
                  key={equipment.id} 
                  className={`shadow-lg border-0 transition-all duration-300 ${
                    justUpdated ? "ring-2 ring-green-500" : ""
                  }`}
                >
                  <CardHeader className="pb-4">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-xl">{equipment.name}</CardTitle>
                      {isRented && (
                        <Badge className="bg-blue-100 text-blue-800">
                          Currently Rented
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-start gap-3">
                        <MapPin className="w-5 h-5 text-green-600 mt-0.5" />
                        <div className="flex-1">
                          <p className="font-medium text-gray-900 mb-1">
                            Current Location
                          </p>
                          <p className="text-sm text-gray-600">
                            {equipment.location}
                          </p>
                          {equipment.latitude && equipment.longitude && (
                            <p className="text-xs text-gray-500 mt-1">
                              {equipment.latitude.toFixed(6)}, {equipment.longitude.toFixed(6)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <Button
                        onClick={() => {
                          setSelectedEquipment(equipment);
                          setShowLocationPicker(true);
                        }}
                        disabled={isUpdating}
                        variant="outline"
                        className="gap-2"
                      >
                        <MapPin className="w-4 h-4" />
                        {isUpdating ? "Updating..." : "Set on Map"}
                      </Button>
                      <Button
                        onClick={() => handleGetCurrentLocation(equipment)}
                        disabled={isUpdating}
                        className="bg-green-600 hover:bg-green-700 gap-2"
                      >
                        <Navigation className="w-4 h-4" />
                        {isUpdating ? "Updating..." : "Use GPS"}
                      </Button>
                    </div>

                    {isRented && (
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-sm text-blue-800">
                          💡 This equipment is currently rented. Updating location helps the renter track it!
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {showLocationPicker && selectedEquipment && (
        <LocationPicker
          onSelect={handleLocationUpdate}
          onClose={() => {
            setShowLocationPicker(false);
            setSelectedEquipment(null);
          }}
          initialLocation={
            selectedEquipment.latitude && selectedEquipment.longitude
              ? { lat: selectedEquipment.latitude, lng: selectedEquipment.longitude }
              : null
          }
        />
      )}
    </div>
  );
}