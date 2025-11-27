import React from 'react';
import { DashboardHeader } from '@/components/DashboardHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const Customers: React.FC = () => {
  return (
    <div className="space-y-6 animate-fade-in">
      <DashboardHeader
        title="Customers"
        subtitle="Manage and view customer information"
      />
      <Card>
        <CardHeader>
          <CardTitle>Customer List</CardTitle>
          <CardDescription>View and manage your customer base</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Customer management features will be displayed here. Connect your backend to see live data.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
