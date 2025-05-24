"use client";

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { LayoutDashboard, Users, MapPinned, Car, Building, Ticket, Settings } from 'lucide-react';

const AdminDashboardPage = () => {
  // This is a placeholder. Actual data fetching and management logic would go here.

  const quickStats = [
    { title: "Total Users", value: "1,234", icon: <Users className="h-6 w-6 text-primary" /> },
    { title: "Active Tours", value: "56", icon: <MapPinned className="h-6 w-6 text-primary" /> },
    { title: "Total Bookings", value: "789", icon: <LayoutDashboard className="h-6 w-6 text-primary" /> },
    { title: "Pending Approvals", value: "12", icon: <Settings className="h-6 w-6 text-primary" /> },
  ];

  const managementLinks = [
    { href: "/admin/tours", label: "Manage Tours", icon: <MapPinned className="mr-2 h-5 w-5" /> },
    { href: "/admin/bookings", label: "Manage Bookings", icon: <LayoutDashboard className="mr-2 h-5 w-5" /> },
    { href: "/admin/users", label: "Manage Users", icon: <Users className="mr-2 h-5 w-5" /> },
    { href: "/admin/shuttles", label: "Manage Shuttles", icon: <Car className="mr-2 h-5 w-5" /> },
    { href: "/admin/hotels", label: "Manage Hotels", icon: <Building className="mr-2 h-5 w-5" /> },
    { href: "/admin/experiences", label: "Manage Experiences", icon: <Ticket className="mr-2 h-5 w-5" /> },
    { href: "/admin/settings", label: "Site Settings", icon: <Settings className="mr-2 h-5 w-5" /> },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {quickStats.map(stat => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              {stat.icon}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{stat.value}</div>
              {/* <p className="text-xs text-muted-foreground">+20.1% from last month</p> */}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Management</CardTitle>
          <CardDescription>Access key management sections of the platform.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {managementLinks.map(link => (
            <Button key={link.href} variant="outline" asChild className="justify-start text-left h-auto py-3">
              <Link href={link.href}>
                {link.icon}
                {link.label}
              </Link>
            </Button>
          ))}
        </CardContent>
      </Card>

      {/* Placeholder for recent activity or charts */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Recent activity feed will be displayed here.</p>
          {/* Example: A list of recent bookings or user registrations */}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminDashboardPage;
