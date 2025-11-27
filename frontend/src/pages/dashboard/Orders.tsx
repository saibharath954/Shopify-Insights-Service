import React from 'react';
import { DashboardHeader } from '@/components/DashboardHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const Orders: React.FC = () => {
  return (
    <div className="space-y-6 animate-fade-in">
      <DashboardHeader
        title="Orders"
        subtitle="Track and manage all orders"
      />
      <Card>
        <CardHeader>
          <CardTitle>Order History</CardTitle>
          <CardDescription>View all orders and their statuses</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Order management features will be displayed here. Connect your backend to see live data.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
