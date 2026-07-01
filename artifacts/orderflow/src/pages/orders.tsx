import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useListActiveOrders, 
  useUpdateOrderStatus,
  useCreateOrder,
  useListMenuItems,
  getListActiveOrdersQueryKey,
  getListOrdersQueryKey,
  getGetDashboardSummaryQueryKey,
  getListLowStockInventoryItemsQueryKey,
  OrderStatus
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Clock, ChefHat, CheckCircle2, User, Hash, PlusCircle, Trash2, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type OrderLine = { menuItemId: string; quantity: number };

function NewOrderDialog() {
  const [open, setOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [lines, setLines] = useState<OrderLine[]>([]);
  const queryClient = useQueryClient();

  const { data: menuItems } = useListMenuItems();
  const availableMenuItems = menuItems?.filter((item) => item.available) ?? [];

  const createOrder = useCreateOrder({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListActiveOrdersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListLowStockInventoryItemsQueryKey() });
        setOpen(false);
        setCustomerName("");
        setTableNumber("");
        setLines([]);
      },
    },
  });

  const addLine = () => {
    if (availableMenuItems.length === 0) return;
    setLines([...lines, { menuItemId: availableMenuItems[0].id, quantity: 1 }]);
  };

  const removeLine = (idx: number) => {
    setLines(lines.filter((_, i) => i !== idx));
  };

  const updateLine = (idx: number, patch: Partial<OrderLine>) => {
    setLines(lines.map((line, i) => (i === idx ? { ...line, ...patch } : line)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0) return;
    createOrder.mutate({
      data: {
        customerName: customerName || undefined,
        tableNumber: tableNumber || undefined,
        items: lines.map((line) => ({ menuItemId: line.menuItemId, quantity: line.quantity })),
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="font-bold">
          + New Order
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Order</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Customer Name</Label>
              <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Table Number</Label>
              <Input value={tableNumber} onChange={(e) => setTableNumber(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Items</Label>
              <Button type="button" variant="outline" size="sm" onClick={addLine} disabled={availableMenuItems.length === 0}>
                <PlusCircle className="w-3 h-3 mr-1" /> Add Item
              </Button>
            </div>
            {lines.length === 0 && (
              <p className="text-sm text-muted-foreground">Add at least one item to the order.</p>
            )}
            {lines.map((line, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Select value={line.menuItemId} onValueChange={(v) => updateLine(idx, { menuItemId: v })}>
                  <SelectTrigger className="flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {availableMenuItems.map((item) => (
                      <SelectItem key={item.id} value={item.id}>{item.name} (${item.price.toFixed(2)})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-1">
                  <Button type="button" variant="outline" size="icon" onClick={() => updateLine(idx, { quantity: Math.max(1, line.quantity - 1) })}>
                    <Minus className="w-3 h-3" />
                  </Button>
                  <span className="w-8 text-center font-mono">{line.quantity}</span>
                  <Button type="button" variant="outline" size="icon" onClick={() => updateLine(idx, { quantity: line.quantity + 1 })}>
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={() => removeLine(idx)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={createOrder.isPending || lines.length === 0}>
              {createOrder.isPending ? "Placing Order..." : "Place Order"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const STATUS_COLUMNS = [
  { id: OrderStatus.pending, label: "Pending", icon: Clock, color: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20" },
  { id: OrderStatus.preparing, label: "Preparing", icon: ChefHat, color: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
  { id: OrderStatus.ready, label: "Ready", icon: CheckCircle2, color: "bg-green-500/10 text-green-600 border-green-500/20" },
];

export default function Orders() {
  const queryClient = useQueryClient();
  const { data: activeOrders = [], isLoading } = useListActiveOrders({
    query: { queryKey: getListActiveOrdersQueryKey(), refetchInterval: 3000 }
  });

  const updateStatus = useUpdateOrderStatus({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListActiveOrdersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      }
    }
  });

  const handleStatusChange = (orderId: string, currentStatus: OrderStatus) => {
    let nextStatus: OrderStatus = OrderStatus.completed;
    if (currentStatus === OrderStatus.pending) nextStatus = OrderStatus.preparing;
    else if (currentStatus === OrderStatus.preparing) nextStatus = OrderStatus.ready;
    else if (currentStatus === OrderStatus.ready) nextStatus = OrderStatus.completed;

    updateStatus.mutate({ id: orderId, data: { status: nextStatus } });
  };

  const handleCancel = (orderId: string) => {
    if (confirm("Are you sure you want to cancel this order?")) {
      updateStatus.mutate({ id: orderId, data: { status: OrderStatus.cancelled } });
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 h-full flex flex-col gap-6 animate-pulse">
        <div className="h-10 bg-muted rounded w-64" />
        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1,2,3].map(i => <div key={i} className="bg-muted/50 rounded-xl h-full border border-border" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 h-[100dvh] flex flex-col gap-6">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Kitchen Board</h1>
          <p className="text-muted-foreground flex items-center gap-2 mt-1">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            Live Sync Active
          </p>
        </div>
        <NewOrderDialog />
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {STATUS_COLUMNS.map((column) => {
          const columnOrders = activeOrders.filter(o => o.status === column.id);
          const Icon = column.icon;

          return (
            <div key={column.id} className="flex flex-col bg-muted/20 border border-border rounded-xl overflow-hidden">
              <div className="p-4 border-b border-border bg-card flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2 font-semibold">
                  <Icon className={cn("w-5 h-5", column.color.split(' ')[1])} />
                  {column.label}
                </div>
                <Badge variant="secondary" className="font-mono text-base">
                  {columnOrders.length}
                </Badge>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {columnOrders.length === 0 && (
                  <div className="h-full flex items-center justify-center text-muted-foreground text-sm border-2 border-dashed border-border rounded-xl">
                    No orders {column.label.toLowerCase()}
                  </div>
                )}
                {columnOrders.map((order) => (
                  <Card key={order.id} className={cn("border-l-4 shadow-sm", 
                    column.id === 'pending' ? 'border-l-yellow-500' :
                    column.id === 'preparing' ? 'border-l-blue-500' : 'border-l-green-500'
                  )}>
                    <CardHeader className="p-4 pb-2">
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <CardTitle className="text-lg flex items-center gap-2">
                            <Hash className="w-4 h-4 text-muted-foreground" />
                            {order.id.slice(0, 6).toUpperCase()}
                          </CardTitle>
                          {order.tableNumber && (
                            <div className="text-sm font-medium bg-primary/10 text-primary px-2 py-0.5 rounded inline-block">
                              Table {order.tableNumber}
                            </div>
                          )}
                        </div>
                        <div className="text-right text-sm text-muted-foreground">
                          {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-2 space-y-3">
                      {order.customerName && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <User className="w-4 h-4" /> {order.customerName}
                        </div>
                      )}
                      <div className="space-y-2">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between text-sm items-start border-b border-border/50 pb-2 last:border-0 last:pb-0">
                            <div>
                              <span className="font-bold mr-2 text-primary">{item.quantity}x</span>
                              <span className="font-medium">{item.name}</span>
                              {item.notes && (
                                <p className="text-xs text-destructive mt-1 bg-destructive/10 px-1.5 py-0.5 rounded inline-block">
                                  Note: {item.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                    <CardFooter className="p-4 pt-0 gap-2">
                      <Button 
                        className="flex-1" 
                        variant={column.id === 'ready' ? 'default' : 'secondary'}
                        onClick={() => handleStatusChange(order.id, order.status)}
                        disabled={updateStatus.isPending}
                      >
                        {column.id === 'pending' ? 'Start Preparing' : 
                         column.id === 'preparing' ? 'Mark Ready' : 'Complete Order'}
                      </Button>
                      {column.id === 'pending' && (
                        <Button 
                          variant="outline" 
                          className="text-destructive border-destructive/20 hover:bg-destructive/10"
                          onClick={() => handleCancel(order.id)}
                          disabled={updateStatus.isPending}
                        >
                          Cancel
                        </Button>
                      )}
                    </CardFooter>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
