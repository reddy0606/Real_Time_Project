import { useQuery } from "@tanstack/react-query";
import { 
  useGetDashboardSummary, 
  useListLowStockInventoryItems,
  getGetDashboardSummaryQueryKey,
  getListLowStockInventoryItemsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AlertCircle, TrendingUp, DollarSign, ShoppingBag, Receipt } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function Dashboard() {
  const { data: summary, isLoading } = useGetDashboardSummary({
    query: { queryKey: getGetDashboardSummaryQueryKey(), refetchInterval: 5000 }
  });

  const { data: lowStock } = useListLowStockInventoryItems({
    query: { queryKey: getListLowStockInventoryItemsQueryKey(), refetchInterval: 10000 }
  });

  if (isLoading) {
    return (
      <div className="p-8 space-y-6 animate-pulse">
        <div className="h-8 bg-muted rounded w-48"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-32 bg-muted rounded-xl"></div>)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dinner Service</h1>
        <p className="text-muted-foreground">Live kitchen command center overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Today's Revenue</CardTitle>
            <DollarSign className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">${((summary?.todayRevenue || 0)).toFixed(2)}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Orders Today</CardTitle>
            <Receipt className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary?.todayOrderCount || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Orders</CardTitle>
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-primary">{summary?.activeOrderCount || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Low Stock Items</CardTitle>
            <AlertCircle className="w-4 h-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-destructive">{summary?.lowStockCount || 0}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Top Selling Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {summary?.topMenuItems?.length === 0 && (
                <div className="text-muted-foreground text-sm">No sales yet today.</div>
              )}
              {summary?.topMenuItems?.map((item) => (
                <div key={item.menuItemId} className="flex items-center justify-between p-4 rounded-lg bg-muted/30 border border-border">
                  <div className="font-medium">{item.name}</div>
                  <div className="text-sm font-mono bg-primary/10 text-primary px-2 py-1 rounded">
                    {item.quantitySold} sold
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-destructive/20 bg-destructive/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <ShoppingBag className="w-5 h-5" />
              Low Stock Alerts
            </CardTitle>
            <CardDescription>Items that need immediate restock</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {lowStock?.length === 0 && (
                <div className="text-sm text-muted-foreground">All items sufficiently stocked.</div>
              )}
              {lowStock?.map(item => (
                <Alert variant="destructive" key={item.id} className="bg-background">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle className="text-sm font-bold">{item.name}</AlertTitle>
                  <AlertDescription className="text-xs flex justify-between items-center mt-1">
                    <span>{item.quantity} {item.unit} left</span>
                    <span className="opacity-70">Threshold: {item.lowStockThreshold}</span>
                  </AlertDescription>
                </Alert>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
