import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SettingsPage() {
 return (
 <div className="space-y-6">
 <div>
 <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
 <p className="text-muted-foreground">Manage your account and preferences.</p>
 </div>

 <Card>
 <CardHeader>
 <CardTitle>Profile</CardTitle>
 </CardHeader>
 <CardContent className="space-y-4">
 <div>
 <label className="text-sm font-medium">Name</label>
 <p className="text-sm text-muted-foreground">Soumya Chakraborty</p>
 </div>
 <div>
 <label className="text-sm font-medium">Email</label>
 <p className="text-sm text-muted-foreground">soumya@example.com</p>
 </div>
 <div>
 <label className="text-sm font-medium">Plan</label>
 <p className="text-sm text-muted-foreground">Free</p>
 </div>
 <Button>Edit Profile</Button>
 </CardContent>
 </Card>
 </div>
 );
}
