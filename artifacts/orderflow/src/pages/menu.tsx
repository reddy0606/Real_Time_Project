import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListMenuItems,
  useCreateMenuItem,
  useUpdateMenuItem,
  useListInventoryItems,
  getListMenuItemsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlusCircle, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";

type RecipeLine = { inventoryItemId: string; quantityUsed: string };

function AddMenuItemDialog() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [recipe, setRecipe] = useState<RecipeLine[]>([]);
  const queryClient = useQueryClient();

  const { data: inventoryItems } = useListInventoryItems();

  const createItem = useCreateMenuItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMenuItemsQueryKey() });
        setOpen(false);
        setName("");
        setCategory("");
        setPrice("");
        setDescription("");
        setRecipe([]);
      },
    },
  });

  const addRecipeLine = () => {
    if (!inventoryItems || inventoryItems.length === 0) return;
    setRecipe([...recipe, { inventoryItemId: inventoryItems[0].id, quantityUsed: "1" }]);
  };

  const removeRecipeLine = (idx: number) => {
    setRecipe(recipe.filter((_, i) => i !== idx));
  };

  const updateRecipeLine = (idx: number, patch: Partial<RecipeLine>) => {
    setRecipe(recipe.map((line, i) => (i === idx ? { ...line, ...patch } : line)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createItem.mutate({
      data: {
        name,
        category,
        price: Number(price),
        description: description || undefined,
        recipe: recipe.map((line) => ({
          inventoryItemId: line.inventoryItemId,
          quantityUsed: Number(line.quantityUsed),
        })),
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="w-4 h-4 mr-2" />
          Add Menu Item
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Menu Item</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Entrees, Drinks..." required />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Price</Label>
            <Input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Recipe (ingredients used)</Label>
              <Button type="button" variant="outline" size="sm" onClick={addRecipeLine} disabled={!inventoryItems?.length}>
                <PlusCircle className="w-3 h-3 mr-1" /> Add Ingredient
              </Button>
            </div>
            {recipe.length === 0 && (
              <p className="text-sm text-muted-foreground">No ingredients added — inventory won't auto-deplete for this item.</p>
            )}
            {recipe.map((line, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Select value={line.inventoryItemId} onValueChange={(v) => updateRecipeLine(idx, { inventoryItemId: v })}>
                  <SelectTrigger className="flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {inventoryItems?.map((inv) => (
                      <SelectItem key={inv.id} value={inv.id}>{inv.name} ({inv.unit})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  step="any"
                  className="w-24"
                  value={line.quantityUsed}
                  onChange={(e) => updateRecipeLine(idx, { quantityUsed: e.target.value })}
                />
                <Button type="button" variant="ghost" size="icon" onClick={() => removeRecipeLine(idx)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={createItem.isPending}>
              {createItem.isPending ? "Adding..." : "Add Menu Item"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Menu() {
  const { data: menuItems, isLoading } = useListMenuItems();
  const queryClient = useQueryClient();

  const updateItem = useUpdateMenuItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMenuItemsQueryKey() });
      },
    },
  });

  if (isLoading) {
    return <div className="p-8 animate-pulse"><div className="h-8 bg-muted w-48 mb-8" /><div className="grid grid-cols-3 gap-6"><div className="h-32 bg-muted/50 rounded-xl" /><div className="h-32 bg-muted/50 rounded-xl" /></div></div>;
  }

  const categories = Array.from(new Set(menuItems?.map(i => i.category) || []));

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Menu Management</h1>
          <p className="text-muted-foreground">Configure items, pricing, and availability.</p>
        </div>
        <AddMenuItemDialog />
      </div>

      <div className="space-y-8">
        {categories.length === 0 && (
          <div className="text-center py-12 border-2 border-dashed border-border rounded-xl text-muted-foreground">
            No menu items defined yet.
          </div>
        )}
        {categories.map(category => (
          <div key={category} className="space-y-4">
            <h2 className="text-xl font-bold border-b border-border pb-2 capitalize">{category}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {menuItems?.filter(i => i.category === category).map(item => (
                <Card key={item.id} className={!item.available ? 'opacity-60 grayscale-[0.3]' : ''}>
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-lg">{item.name}</CardTitle>
                      <div className="font-mono font-bold text-primary">${item.price.toFixed(2)}</div>
                    </div>
                    {item.description && (
                      <CardDescription className="line-clamp-2 mt-1">{item.description}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex items-center justify-between mt-4">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={item.available}
                          onCheckedChange={(checked) => updateItem.mutate({ id: item.id, data: { available: checked } })}
                        />
                        <span className="text-sm font-medium">
                          {item.available ? 'Available' : 'Sold Out'}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
