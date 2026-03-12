import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label } from '@/components/ui';
import { Ingredient, Recipe, RecipeItem } from '@/types';
import { Plus, Trash2 } from 'lucide-react';

export default function Recipes() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    type: 'dish' as 'dish' | 'prep',
    sale_price: 0,
    items: [] as { item_type: 'ingredient' | 'recipe'; item_id: number; quantity: number }[]
  });

  const fetchData = () => {
    fetch('/api/recipes').then((res) => res.json()).then(setRecipes);
    fetch('/api/ingredients').then((res) => res.json()).then(setIngredients);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/recipes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    setIsAdding(false);
    setFormData({ name: '', type: 'dish', sale_price: 0, items: [] });
    fetchData();
  };

  const addItem = () => {
    if (ingredients.length === 0) return;
    setFormData({
      ...formData,
      items: [...formData.items, { item_type: 'ingredient', item_id: ingredients[0].id, quantity: 1 }]
    });
  };

  const removeItem = (index: number) => {
    const newItems = [...formData.items];
    newItems.splice(index, 1);
    setFormData({ ...formData, items: newItems });
  };

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, items: newItems });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-neutral-900">Recetas y Escandallos</h1>
        <Button onClick={() => setIsAdding(!isAdding)}>
          <Plus className="w-4 h-4 mr-2" />
          Nueva Receta
        </Button>
      </div>

      {isAdding && (
        <Card>
          <CardHeader>
            <CardTitle>Crear Receta</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Nombre de la Receta</Label>
                  <Input 
                    required 
                    value={formData.name} 
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })} 
                    placeholder="Ej. Pizza Margarita"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Tipo</Label>
                  <select 
                    className="flex h-9 w-full rounded-md border border-neutral-200 bg-transparent px-3 py-1 text-sm shadow-sm"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as 'dish' | 'prep' })}
                  >
                    <option value="dish">Plato Final (Venta)</option>
                    <option value="prep">Sub-receta (Preparación)</option>
                  </select>
                </div>
                {formData.type === 'dish' && (
                  <div className="space-y-2">
                    <Label>Precio de Venta</Label>
                    <Input 
                      type="number" 
                      required 
                      min="0" 
                      step="0.01"
                      value={formData.sale_price} 
                      onChange={(e) => setFormData({ ...formData, sale_price: parseFloat(e.target.value) })} 
                    />
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-medium">Ingredientes</h3>
                  <Button type="button" variant="outline" size="sm" onClick={addItem}>
                    <Plus className="w-4 h-4 mr-2" />
                    Agregar Ingrediente
                  </Button>
                </div>
                
                {formData.items.map((item, idx) => (
                  <div key={idx} className="flex items-end gap-4 p-4 bg-neutral-50 rounded-lg border border-neutral-200">
                    <div className="flex-1 space-y-2">
                      <Label>Tipo de Item</Label>
                      <select 
                        className="flex h-9 w-full rounded-md border border-neutral-200 bg-white px-3 py-1 text-sm"
                        value={item.item_type}
                        onChange={(e) => {
                          const type = e.target.value as 'ingredient' | 'recipe';
                          updateItem(idx, 'item_type', type);
                          // Reset item_id to first available
                          if (type === 'ingredient' && ingredients.length > 0) updateItem(idx, 'item_id', ingredients[0].id);
                          if (type === 'recipe' && recipes.length > 0) updateItem(idx, 'item_id', recipes[0].id);
                        }}
                      >
                        <option value="ingredient">Insumo Base</option>
                        <option value="recipe">Sub-receta</option>
                      </select>
                    </div>
                    <div className="flex-1 space-y-2">
                      <Label>Seleccionar</Label>
                      <select 
                        className="flex h-9 w-full rounded-md border border-neutral-200 bg-white px-3 py-1 text-sm"
                        value={item.item_id}
                        onChange={(e) => updateItem(idx, 'item_id', parseInt(e.target.value))}
                      >
                        {item.item_type === 'ingredient' 
                          ? ingredients.map(i => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)
                          : recipes.filter(r => r.type === 'prep').map(r => <option key={r.id} value={r.id}>{r.name}</option>)
                        }
                      </select>
                    </div>
                    <div className="flex-1 space-y-2">
                      <Label>Cantidad</Label>
                      <Input 
                        type="number" 
                        required 
                        min="0.001" 
                        step="0.001"
                        value={item.quantity} 
                        onChange={(e) => updateItem(idx, 'quantity', parseFloat(e.target.value))} 
                      />
                    </div>
                    <Button type="button" variant="destructive" onClick={() => removeItem(idx)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200">
                <Button type="button" variant="outline" onClick={() => setIsAdding(false)}>Cancelar</Button>
                <Button type="submit" disabled={formData.items.length === 0}>Guardar Receta</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-neutral-500 uppercase bg-neutral-50 border-b border-neutral-200">
              <tr>
                <th className="px-6 py-3">Nombre</th>
                <th className="px-6 py-3">Tipo</th>
                <th className="px-6 py-3">Precio Venta</th>
              </tr>
            </thead>
            <tbody>
              {recipes.map((item) => (
                <tr key={item.id} className="bg-white border-b border-neutral-100 hover:bg-neutral-50">
                  <td className="px-6 py-4 font-medium text-neutral-900">{item.name}</td>
                  <td className="px-6 py-4">
                    {item.type === 'dish' ? (
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">Plato Final</span>
                    ) : (
                      <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-medium">Sub-receta</span>
                    )}
                  </td>
                  <td className="px-6 py-4 font-mono">
                    {item.type === 'dish' ? `$${item.sale_price.toFixed(2)}` : '-'}
                  </td>
                </tr>
              ))}
              {recipes.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-neutral-500">
                    No hay recetas registradas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
