export default function DashboardPage() {
 return (
 <div className="space-y-6">
 <div>
 <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
 <p className="text-muted-foreground">Welcome back! Here's your financial overview.</p>
 </div>

 {/* Stats Grid */}
 <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
 <StatsCard title="Total Expenses" value="₹45,231" change="+20.1%" />
 <StatsCard title="This Month" value="₹12,450" change="+15.3%" />
 <StatsCard title="Pending Invoices" value="3" change="₹8,200" />
 <StatsCard title="GST Liability" value="₹2,250" change="Due in 15 days" />
 </div>

 {/* Recent Activity */}
 <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
 <Card className="col-span-4">
 <CardHeader>
 <CardTitle>Recent Transactions</CardTitle>
 </CardHeader>
 <CardContent>
 <p className="text-sm text-muted-foreground">No transactions yet. Start by scanning a receipt!</p>
 </CardContent>
 </Card>

 <Card className="col-span-3">
 <CardHeader>
 <CardTitle>Quick Actions</CardTitle>
 </CardHeader>
 <CardContent className="space-y-2">
 <Button className="w-full" variant="outline">Scan Receipt</Button>
 <Button className="w-full" variant="outline">Create Invoice</Button>
 <Button className="w-full" variant="outline">Add Expense</Button>
 </CardContent>
 </Card>
 </div>
 </div>
 );
}

function StatsCard({ title, value, change }: { title: string; value: string; change: string }) {
 return (
 <Card>
 <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
 <CardTitle className="text-sm font-medium">{title}</CardTitle>
 </CardHeader>
 <CardContent>
 <div className="text-2xl font-bold">{value}</div>
 <p className="text-xs text-muted-foreground">{change}</p>
 </CardContent>
 </Card>
 );
}

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
