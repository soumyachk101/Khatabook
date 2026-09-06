import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ExpensesPage() {
 return (
 <div className="space-y-6">
 <div className="flex items-center justify-between">
 <div>
 <h1 className="text-3xl font-bold tracking-tight">Expenses</h1>
 <p className="text-muted-foreground">Track and categorize your business expenses.</p>
 </div>
 <Button>Add Expense</Button>
 </div>

 <div className="grid gap-4 md:grid-cols-2">
 <Card>
 <CardHeader>
 <CardTitle>By Category</CardTitle>
 </CardHeader>
 <CardContent>
 <p className="text-sm text-muted-foreground">No expenses recorded yet.</p>
 </CardContent>
 </Card>

 <Card>
 <CardHeader>
 <CardTitle>Recent Expenses</CardTitle>
 </CardHeader>
 <CardContent>
 <p className="text-sm text-muted-foreground">No expenses yet.</p>
 </CardContent>
 </Card>
 </div>
 </div>
 );
}
