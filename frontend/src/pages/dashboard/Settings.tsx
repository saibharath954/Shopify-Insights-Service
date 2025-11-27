import React from 'react';
import { DashboardHeader } from '@/components/DashboardHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export const Settings: React.FC = () => {
  return (
    <div className="space-y-6 animate-fade-in">
      <DashboardHeader
        title="Settings"
        subtitle="Manage your account and integrations"
      />
      
      <Card>
        <CardHeader>
          <CardTitle>Shopify Integration</CardTitle>
          <CardDescription>Configure your Shopify store connection</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="shopUrl">Shop URL</Label>
            <Input
              id="shopUrl"
              placeholder="your-store.myshopify.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="apiKey">API Access Token</Label>
            <Input
              id="apiKey"
              type="password"
              placeholder="shpat_..."
            />
          </div>
          <Button>Save Changes</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Account Settings</CardTitle>
          <CardDescription>Update your account information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="businessName">Business Name</Label>
            <Input
              id="businessName"
              placeholder="My Store"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="name@example.com"
            />
          </div>
          <Button>Update Account</Button>
        </CardContent>
      </Card>
    </div>
  );
};
