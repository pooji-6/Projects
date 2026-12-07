import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, User, Phone, CheckCircle, XCircle } from "lucide-react";
import { format } from "date-fns";

export default function BookingRequests() {
  const [user, setUser] = React.useState(null);
  const queryClient = useQueryClient();

  React.useEffect(() => {
    const fetchUser = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    };
    fetchUser();
  }, []);

  const { data: bookings, isLoading } = useQuery({
    queryKey: ['booking-requests', user?.id],
    queryFn: () => base44.entities.Booking.filter({ owner_id: user?.id }, '-created_date'),
    initialData: [],
    enabled: !!user,
  });

  const updateBookingMutation = useMutation({
    mutationFn: ({ id, status }) => base44.entities.Booking.update(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['booking-requests'] });
    },
  });

  const handleStatusUpdate = (booking, status) => {
    updateBookingMutation.mutate({ id: booking.id, status });
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: "bg-yellow-100 text-yellow-800",
      confirmed: "bg-blue-100 text-blue-800",
      active: "bg-green-100 text-green-800",
      completed: "bg-gray-100 text-gray-800",
      cancelled: "bg-red-100 text-red-800"
    };
    return colors[status] || colors.pending;
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-green-900 mb-2">
            Booking Requests
          </h1>
          <p className="text-gray-600 text-lg">
            Manage rental requests for your equipment
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-6 animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <Card className="shadow-lg border-0">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-700 mb-2">No booking requests yet</h3>
              <p className="text-gray-500">Requests will appear here when farmers book your equipment</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {bookings.map((booking) => (
              <Card key={booking.id} className="shadow-lg border-0 hover:shadow-xl transition-shadow duration-300">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-2xl mb-2">
                        {booking.equipment_name}
                      </CardTitle>
                      <Badge className={getStatusColor(booking.status)}>
                        {booking.status}
                      </Badge>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-bold text-green-700">
                        ₹{booking.total_cost}
                      </p>
                      <p className="text-sm text-gray-500">Rental Amount</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-6 mb-6">
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 text-gray-700">
                        <User className="w-5 h-5 text-green-600" />
                        <div>
                          <p className="text-sm text-gray-500">Farmer</p>
                          <p className="font-medium">{booking.farmer_name}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-gray-700">
                        <Phone className="w-5 h-5 text-green-600" />
                        <div>
                          <p className="text-sm text-gray-500">Contact</p>
                          <p className="font-medium">{booking.farmer_contact || "Not provided"}</p>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 text-gray-700">
                        <Calendar className="w-5 h-5 text-green-600" />
                        <div>
                          <p className="text-sm text-gray-500">Rental Period</p>
                          <p className="font-medium">
                            {format(new Date(booking.start_date), "MMM d")} - {format(new Date(booking.end_date), "MMM d, yyyy")}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {booking.status === "pending" && (
                    <div className="flex gap-3">
                      <Button
                        onClick={() => handleStatusUpdate(booking, "confirmed")}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Confirm Booking
                      </Button>
                      <Button
                        onClick={() => handleStatusUpdate(booking, "cancelled")}
                        variant="outline"
                        className="flex-1 border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <XCircle className="w-4 h-4 mr-2" />
                        Decline
                      </Button>
                    </div>
                  )}

                  {booking.status === "confirmed" && (
                    <Button
                      onClick={() => handleStatusUpdate(booking, "active")}
                      className="w-full bg-blue-600 hover:bg-blue-700"
                    >
                      Mark as Active
                    </Button>
                  )}

                  {booking.status === "active" && (
                    <Button
                      onClick={() => handleStatusUpdate(booking, "completed")}
                      className="w-full bg-gray-600 hover:bg-gray-700"
                    >
                      Mark as Completed
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}