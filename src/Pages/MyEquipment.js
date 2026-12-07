import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

import EquipmentCard from "../components/catalog/EquipmentCard";
import AddEquipmentModal from "../components/owner/AddEquipmentModal";

export default function MyEquipment() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [user, setUser] = React.useState(null);
  const queryClient = useQueryClient();

  React.useEffect(() => {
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

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-green-900 mb-2">
              My Equipment
            </h1>
            <p className="text-gray-600 text-lg">
              Manage your equipment listings
            </p>
          </div>
          <Button
            onClick={() => setShowAddModal(true)}
            className="bg-green-600 hover:bg-green-700 h-12 px-6"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Equipment
          </Button>
        </div>

        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-6 animate-pulse">
                <div className="w-full h-48 bg-gray-200 rounded-xl mb-4"></div>
                <div className="h-6 bg-gray-200 rounded mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3"></div>
              </div>
            ))}
          </div>
        ) : myEquipment.length === 0 ? (
          <Card className="shadow-lg border-0">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Plus className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-700 mb-2">No equipment listed yet</h3>
              <p className="text-gray-500 mb-6">Start earning by listing your equipment!</p>
              <Button
                onClick={() => setShowAddModal(true)}
                className="bg-green-600 hover:bg-green-700"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Your First Equipment
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {myEquipment.map((item) => (
              <EquipmentCard
                key={item.id}
                equipment={item}
                showOwnerInfo={false}
              />
            ))}
          </div>
        )}
      </div>

      {showAddModal && (
        <AddEquipmentModal
          onClose={() => setShowAddModal(false)}
          user={user}
        />
      )}
    </div>
  );
}