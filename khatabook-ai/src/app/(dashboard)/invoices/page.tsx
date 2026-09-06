import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function InvoicesPage() {
 return (
 <div className="space-y-6">
 <div className="flex items-center justify-between">
 <div>
 <h1 className="text-3xl font-bold tracking-tight">Invoices</h1>
 <p className="text-muted-foreground">Manage and send invoices to your clients.</p>
 </div>
 <Button>Create Invoice</Button>
 </div>

 <Card>
 <CardHeader>
 <CardTitle>Recent Invoices</CardTitle>
 </CardHeader>
 <CardContent>
 <p className="text-sm text-muted-foreground">No invoices yet. Create your first invoice to get started.</p>
 </CardContent>
 </Card>
 </div>
 );
}
