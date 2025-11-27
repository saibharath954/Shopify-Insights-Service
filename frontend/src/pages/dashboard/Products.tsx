import React from 'react';
import { DashboardHeader } from '@/components/DashboardHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const Products: React.FC = () => {
  return (
    <div className="space-y-6 animate-fade-in">
      <DashboardHeader
        title="Products"
        subtitle="Manage your product catalog"
      />
      <Card>
        <CardHeader>
          <CardTitle>Product Catalog</CardTitle>
          <CardDescription>View and manage your products</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Product management features will be displayed here. Connect your backend to see live data.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
