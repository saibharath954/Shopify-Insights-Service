import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, BarChart3, Users, ShoppingBag } from 'lucide-react';
import { authApi } from '@/lib/api';

const Index = () => {
  const navigate = useNavigate();

  useEffect(() => {
    if (authApi.isAuthenticated()) {
      navigate('/dashboard');
    }
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container mx-auto px-4 py-16">
        {/* Hero Section */}
        <div className="text-center mb-16 animate-fade-in">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary via-chart-1 to-chart-2 bg-clip-text text-transparent">
            Shopify Insights Dashboard
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Multi-tenant data ingestion and analytics platform for Shopify stores.
            Track customers, orders, and revenue in real-time.
          </p>
          <div className="flex gap-4 justify-center">
            <Button size="lg" onClick={() => navigate('/auth/register')}>
              Get Started <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('/auth/login')}>
              Sign In
            </Button>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <div className="p-6 rounded-lg border border-border bg-card hover:shadow-lg transition-shadow animate-scale-in">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <BarChart3 className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Real-time Analytics</h3>
            <p className="text-muted-foreground">
              Track key metrics including revenue, orders, and customer behavior with beautiful charts and insights.
            </p>
          </div>

          <div className="p-6 rounded-lg border border-border bg-card hover:shadow-lg transition-shadow animate-scale-in" style={{ animationDelay: '0.1s' }}>
            <div className="h-12 w-12 rounded-lg bg-chart-2/10 flex items-center justify-center mb-4">
              <Users className="h-6 w-6 text-chart-2" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Customer Insights</h3>
            <p className="text-muted-foreground">
              Understand your customers better with detailed analytics and spending patterns.
            </p>
          </div>

          <div className="p-6 rounded-lg border border-border bg-card hover:shadow-lg transition-shadow animate-scale-in" style={{ animationDelay: '0.2s' }}>
            <div className="h-12 w-12 rounded-lg bg-chart-3/10 flex items-center justify-center mb-4">
              <ShoppingBag className="h-6 w-6 text-chart-3" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Automated Sync</h3>
            <p className="text-muted-foreground">
              Automatic data ingestion via webhooks and scheduled jobs keeps your data fresh.
            </p>
          </div>
        </div>

        {/* Tech Stack */}
        <div className="mt-20 text-center">
          <h2 className="text-2xl font-bold mb-8 text-muted-foreground">Built with Modern Technologies</h2>
          <div className="flex flex-wrap gap-4 justify-center text-sm">
            {['React', 'TypeScript', 'Tailwind CSS', 'Recharts', 'Node.js', 'Express', 'MySQL', 'Prisma'].map((tech) => (
              <span key={tech} className="px-4 py-2 rounded-full bg-secondary text-secondary-foreground font-medium">
                {tech}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
