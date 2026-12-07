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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Upload, Loader2, MapPin, Navigation } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

import LocationPicker from "./LocationPicker";

export default function AddEquipmentModal({ onClose, user }) {
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    description: "",
    rental_price_per_day: "",
    location: "",
    latitude: null,
    longitude: null,
    owner_contact: "",
    condition: "good",
    specifications: "",
  });
  const [imageFile, setImageFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [locationError, setLocationError] = useState("");
  const queryClient = useQueryClient();

  const createEquipmentMutation = useMutation({
    mutationFn: (equipmentData) => base44.entities.Equipment.create(equipmentData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-equipment'] });
      onClose();
    },
  });

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const handleLocationSelect = (locationData) => {
    setFormData({
      ...formData,
      latitude: locationData.lat,
      longitude: locationData.lng,
      location: locationData.address || `${locationData.lat.toFixed(4)}, ${locationData.lng.toFixed(4)}`,
    });
    setShowLocationPicker(false);
    setLocationError("");
  };

  const handleGetCurrentLocation = () => {
    if (navigator.geolocation) {
      setIsUploading(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData({
            ...formData,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            location: `${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`,
          });
          setLocationError("");
          setIsUploading(false);
        },
        (error) => {
          setLocationError("Unable to get your location. Please select manually on the map.");
          setIsUploading(false);
        }
      );
    } else {
      setLocationError("Geolocation is not supported by your browser.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.latitude || !formData.longitude) {
      setLocationError("Please select equipment location on the map");
      return;
    }

    let imageUrl = "";
    if (imageFile) {
      setIsUploading(true);
      try {
        const { file_url } = await base44.integrations.Core.UploadFile({ file: imageFile });
        imageUrl = file_url;
      } catch (error) {
        console.error("Error uploading image:", error);
      }
      setIsUploading(false);
    }

    const equipmentData = {
      ...formData,
      rental_price_per_day: parseFloat(formData.rental_price_per_day),
      owner_id: user.id,
      owner_name: user.full_name,
      image_url: imageUrl,
      available: true,
    };

    createEquipmentMutation.mutate(equipmentData);
  };

  return (
    <>
      <Dialog open={!showLocationPicker} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Add New Equipment</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">Equipment Name *</Label>
              <Input
                id="name"
                placeholder="e.g., John Deere Tractor 5050D"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="category">Category *</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData({ ...formData, category: value })}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tractor">Tractor</SelectItem>
                  <SelectItem value="harvester">Harvester</SelectItem>
                  <SelectItem value="plough">Plough</SelectItem>
                  <SelectItem value="seeder">Seeder</SelectItem>
                  <SelectItem value="sprayer">Sprayer</SelectItem>
                  <SelectItem value="irrigation">Irrigation</SelectItem>
                  <SelectItem value="thresher">Thresher</SelectItem>
                  <SelectItem value="cultivator">Cultivator</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Describe your equipment..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="rental_price">Rental Price (₹/day) *</Label>
                <Input
                  id="rental_price"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="500"
                  value={formData.rental_price_per_day}
                  onChange={(e) => setFormData({ ...formData, rental_price_per_day: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="contact">Contact Number</Label>
                <Input
                  id="contact"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={formData.owner_contact}
                  onChange={(e) => setFormData({ ...formData, owner_contact: e.target.value })}
                />
              </div>
            </div>

            {/* Location Selection */}
            <div>
              <Label>Equipment Location *</Label>
              <div className="mt-2 space-y-3">
                {formData.latitude && formData.longitude ? (
                  <div className="p-4 bg-green-50 border-2 border-green-200 rounded-lg">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <MapPin className="w-5 h-5 text-green-600 mt-1" />
                        <div>
                          <p className="font-medium text-green-900">Location Selected</p>
                          <p className="text-sm text-green-700 mt-1">{formData.location}</p>
                          <p className="text-xs text-green-600 mt-1">
                            Coordinates: {formData.latitude.toFixed(6)}, {formData.longitude.toFixed(6)}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowLocationPicker(true)}
                        className="border-green-300 text-green-700 hover:bg-green-100"
                      >
                        Change
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Button
                      type="button"
                      onClick={() => setShowLocationPicker(true)}
                      className="w-full h-12 bg-green-600 hover:bg-green-700"
                    >
                      <MapPin className="w-5 h-5 mr-2" />
                      Select Location on Map
                    </Button>
                    
                    <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t border-gray-300" />
                      </div>
                      <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-white px-2 text-gray-500">Or</span>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleGetCurrentLocation}
                      disabled={isUploading}
                      className="w-full h-12"
                    >
                      {isUploading ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          Getting location...
                        </>
                      ) : (
                        <>
                          <Navigation className="w-5 h-5 mr-2" />
                          Use Current Location
                        </>
                      )}
                    </Button>
                  </div>
                )}
                
                {locationError && (
                  <Alert variant="destructive">
                    <AlertDescription>{locationError}</AlertDescription>
                  </Alert>
                )}
              </div>
            </div>

            <div>
              <Label htmlFor="condition">Condition *</Label>
              <Select
                value={formData.condition}
                onValueChange={(value) => setFormData({ ...formData, condition: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="excellent">Excellent</SelectItem>
                  <SelectItem value="good">Good</SelectItem>
                  <SelectItem value="fair">Fair</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="specifications">Technical Specifications</Label>
              <Textarea
                id="specifications"
                placeholder="Engine power, capacity, features..."
                value={formData.specifications}
                onChange={(e) => setFormData({ ...formData, specifications: e.target.value })}
                rows={2}
              />
            </div>

            <div>
              <Label htmlFor="image">Equipment Photo</Label>
              <div className="mt-2">
                <label
                  htmlFor="image"
                  className="flex items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-green-500 transition-colors"
                >
                  <div className="text-center">
                    <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm text-gray-600">
                      {imageFile ? imageFile.name : "Click to upload image"}
                    </p>
                  </div>
                  <input
                    id="image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isUploading || createEquipmentMutation.isPending}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                {isUploading || createEquipmentMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {isUploading ? "Uploading..." : "Adding..."}
                  </>
                ) : (
                  "Add Equipment"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {showLocationPicker && (
        <LocationPicker
          onSelect={handleLocationSelect}
          onClose={() => setShowLocationPicker(false)}
          initialLocation={
            formData.latitude && formData.longitude
              ? { lat: formData.latitude, lng: formData.longitude }
              : null
          }
        />
      )}
    </>
  );
}