import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { MapPin, User, Phone, Calendar, Package, CheckCircle, Navigation, ExternalLink } from "lucide-react";
import { differenceInDays, format } from "date-fns";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";

export default function EquipmentDetailModal({ equipment, onClose }) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [purpose, setPurpose] = useState("");
  const [user, setUser] = React.useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const queryClient = useQueryClient();

  React.useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    };
    fetchUser();
  }, []);

  const createBookingMutation = useMutation({
    mutationFn: (bookingData) => base44.entities.Booking.create(bookingData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      setShowSuccess(true);
      setTimeout(() => {
        onClose();
      }, 2000);
    },
  });

  const calculateTotalCost = () => {
    if (!startDate || !endDate) return 0;
    const days = differenceInDays(new Date(endDate), new Date(startDate)) + 1;
    return days * equipment.rental_price_per_day;
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    
    const bookingData = {
      equipment_id: equipment.id,
      equipment_name: equipment.name,
      farmer_id: user.id,
      farmer_name: user.full_name,
      farmer_contact: user.phone || "",
      owner_id: equipment.owner_id,
      start_date: startDate,
      end_date: endDate,
      total_cost: calculateTotalCost(),
      purpose: purpose,
      status: "pending"
    };

    createBookingMutation.mutate(bookingData);
  };

  const openInGoogleMaps = () => {
    if (equipment.latitude && equipment.longitude) {
      window.open(
        `https://www.google.com/maps?q=${equipment.latitude},${equipment.longitude}`,
        '_blank'
      );
    }
  };

  if (showSuccess) {
    return (
      <Dialog open={true} onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <div className="text-center py-8">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">
              Booking Requested!
            </h3>
            <p className="text-gray-600">
              Your booking request has been sent to the owner. You'll be notified once they respond.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-3xl">{equipment.name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Equipment Image */}
          <div className="relative h-64 bg-gradient-to-br from-green-100 to-green-200 rounded-xl overflow-hidden">
            {equipment.image_url ? (
              <img
                src={equipment.image_url}
                alt={equipment.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-8xl">🚜</div>
              </div>
            )}
          </div>

          {/* Location Map */}
          {equipment.latitude && equipment.longitude && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-green-600" />
                  Equipment Location
                </h4>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={openInGoogleMaps}
                  className="gap-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open in Google Maps
                </Button>
              </div>
              <div className="h-64 rounded-xl overflow-hidden border-2 border-gray-200">
                <MapContainer
                  center={[equipment.latitude, equipment.longitude]}
                  zoom={13}
                  style={{ height: "100%", width: "100%" }}
                  scrollWheelZoom={false}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <Marker position={[equipment.latitude, equipment.longitude]} />
                </MapContainer>
              </div>
              <p className="text-sm text-gray-600">
                <MapPin className="w-4 h-4 inline mr-1 text-green-600" />
                {equipment.location}
              </p>
            </div>
          )}

          {/* Equipment Details */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-500 mb-1">Category</p>
                <Badge className="text-sm">{equipment.category}</Badge>
              </div>

              {equipment.owner_name && (
                <div className="flex items-center gap-2 text-gray-700">
                  <User className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="text-sm text-gray-500">Owner</p>
                    <p className="font-medium">{equipment.owner_name}</p>
                  </div>
                </div>
              )}

              {equipment.owner_contact && (
                <div className="flex items-center gap-2 text-gray-700">
                  <Phone className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="text-sm text-gray-500">Contact</p>
                    <p className="font-medium">{equipment.owner_contact}</p>
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="bg-green-50 rounded-xl p-6 border-2 border-green-200">
                <p className="text-sm text-gray-600 mb-2">Rental Price</p>
                <p className="text-4xl font-bold text-green-700">
                  ₹{equipment.rental_price_per_day}
                </p>
                <p className="text-gray-600">per day</p>
              </div>
            </div>
          </div>

          {equipment.description && (
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Description</h4>
              <p className="text-gray-700">{equipment.description}</p>
            </div>
          )}

          {equipment.specifications && (
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Specifications</h4>
              <p className="text-gray-700">{equipment.specifications}</p>
            </div>
          )}

          {/* Booking Form */}
          {user?.user_type === "farmer" && (
            <form onSubmit={handleBooking} className="space-y-4 border-t pt-6">
              <h4 className="text-xl font-bold text-gray-900">Book this Equipment</h4>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="start_date">Start Date</Label>
                  <Input
                    id="start_date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="end_date">End Date</Label>
                  <Input
                    id="end_date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    min={startDate || new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="purpose">Purpose / Crop Name</Label>
                <Textarea
                  id="purpose"
                  placeholder="e.g., Paddy cultivation"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  rows={2}
                />
              </div>

              {startDate && endDate && (
                <div className="bg-amber-50 rounded-xl p-4 border-2 border-amber-200">
                  <p className="text-sm text-gray-600 mb-1">Total Cost</p>
                  <p className="text-3xl font-bold text-amber-700">
                    ₹{calculateTotalCost()}
                  </p>
                  <p className="text-sm text-gray-600">
                    for {differenceInDays(new Date(endDate), new Date(startDate)) + 1} days
                  </p>
                </div>
              )}

              <Button
                type="submit"
                disabled={createBookingMutation.isPending}
                className="w-full h-12 bg-green-600 hover:bg-green-700 text-lg"
              >
                {createBookingMutation.isPending ? "Processing..." : "Request Booking"}
              </Button>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}