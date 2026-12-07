import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, DollarSign, User, Navigation } from "lucide-react";

export default function EquipmentCard({ equipment, onClick, showOwnerInfo = true }) {
  const categoryColors = {
    tractor: "bg-amber-100 text-amber-800",
    harvester: "bg-green-100 text-green-800",
    plough: "bg-brown-100 text-brown-800",
    seeder: "bg-blue-100 text-blue-800",
    sprayer: "bg-purple-100 text-purple-800",
    irrigation: "bg-cyan-100 text-cyan-800",
    thresher: "bg-orange-100 text-orange-800",
    cultivator: "bg-lime-100 text-lime-800",
    other: "bg-gray-100 text-gray-800"
  };

  const openInMaps = (e) => {
    e.stopPropagation();
    if (equipment.latitude && equipment.longitude) {
      window.open(
        `https://www.google.com/maps?q=${equipment.latitude},${equipment.longitude}`,
        '_blank'
      );
    }
  };

  return (
    <Card
      onClick={onClick}
      className="cursor-pointer hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 border-0 overflow-hidden"
    >
      <div className="relative h-56 bg-gradient-to-br from-green-100 to-green-200 overflow-hidden">
        {equipment.image_url ? (
          <img
            src={equipment.image_url}
            alt={equipment.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-6xl">🚜</div>
          </div>
        )}
        <div className="absolute top-4 right-4">
          <Badge className={categoryColors[equipment.category] || categoryColors.other}>
            {equipment.category}
          </Badge>
        </div>
      </div>
      <CardContent className="p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-2">
          {equipment.name}
        </h3>
        
        <div className="space-y-2 mb-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-gray-600 flex-1 min-w-0">
              <MapPin className="w-4 h-4 text-green-600 flex-shrink-0" />
              <span className="text-sm truncate">{equipment.location}</span>
            </div>
            {equipment.latitude && equipment.longitude && (
              <button
                onClick={openInMaps}
                className="flex-shrink-0 p-1.5 hover:bg-green-50 rounded-full transition-colors"
                title="View on map"
              >
                <Navigation className="w-4 h-4 text-green-600" />
              </button>
            )}
          </div>
          {showOwnerInfo && equipment.owner_name && (
            <div className="flex items-center gap-2 text-gray-600">
              <User className="w-4 h-4 text-green-600" />
              <span className="text-sm">{equipment.owner_name}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <div>
            <p className="text-sm text-gray-500">Rental Price</p>
            <p className="text-2xl font-bold text-green-700">
              ₹{equipment.rental_price_per_day}
              <span className="text-sm text-gray-500 font-normal">/day</span>
            </p>
          </div>
          {equipment.condition && (
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              {equipment.condition}
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}