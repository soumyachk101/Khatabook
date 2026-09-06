import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ReceiptsPage() {
 return (
 <div className="space-y-6">
 <div>
 <h1 className="text-3xl font-bold tracking-tight">Receipt Scanner</h1>
 <p className="text-muted-foreground">Upload a receipt and let AI extract the details.</p>
 </div>

 <Card>
 <CardHeader>
 <CardTitle>Upload Receipt</CardTitle>
 </CardHeader>
 <CardContent>
 <div className="border-2 border-dashed rounded-lg p-12 text-center">
 <p className="text-muted-foreground mb-4">Drag and drop a receipt image here, or click to browse</p>
 <Button>Choose File</Button>
 </div>
 </CardContent>
 </Card>
 </div>
 );
}
