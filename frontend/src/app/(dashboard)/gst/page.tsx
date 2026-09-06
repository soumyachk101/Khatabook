import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function GSTPage() {
 return (
 <div className="space-y-6">
 <div>
 <h1 className="text-3xl font-bold tracking-tight">GST Reports</h1>
 <p className="text-muted-foreground">Generate and download your GST returns.</p>
 </div>

 <div className="grid gap-4 md:grid-cols-2">
 <Card>
 <CardHeader>
 <CardTitle>GSTR-1</CardTitle>
 </CardHeader>
 <CardContent>
 <p className="text-sm text-muted-foreground mb-4">Outward supplies report</p>
 <Button variant="outline" className="w-full">Generate GSTR-1</Button>
 </CardContent>
 </Card>

 <Card>
 <CardHeader>
 <CardTitle>GSTR-3B</CardTitle>
 </CardHeader>
 <CardContent>
 <p className="text-sm text-muted-foreground mb-4">Monthly return summary</p>
 <Button variant="outline" className="w-full">Generate GSTR-3B</Button>
 </CardContent>
 </Card>
 </div>
 </div>
 );
}
