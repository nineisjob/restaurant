import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label } from '@/components/ui';
import { Ingredient, Movement } from '@/types';
import { Plus, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

export default function Movements() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  
  const [formData, setFormData] = useState({
    type: 'purchase' as 'purchase' | 'waste' | 'adjustment',
    date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
    notes: '',
    items: [] as { ingredient_id: number; quantity: number; unit_cost: number }[]
  });

  const fetchIngredients = () => {
    fetch('/api/ingredients').then((res) => res.json()).then(setIngredients);
  };

  useEffect(() => {
    fetchIngredients();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/movements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    setIsAdding(false);
    setFormData({ type: 'purchase', date: format(new Date(), "yyyy-MM-dd'T'HH:mm"), notes: '', items: [] });
    fetchIngredients(); // Refresh stock
  };

  const addItem = () => {
    if (ingredients.length === 0) return;
    setFormData({
      ...formData,
      items: [...formData.items, { ingredient_id: ingredients[0].id, quantity: 1, unit_cost: 0 }]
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
        <h1 className="text-2xl font-bold text-neutral-900">Movimientos de Inventario</h1>
        <Button onClick={() => setIsAdding(!isAdding)}>
          <Plus className="w-4 h-4 mr-2" />
          Registrar Movimiento
        </Button>
      </div>

      {isAdding && (
        <Card>
          <CardHeader>
            <CardTitle>Nuevo Movimiento</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Tipo de Movimiento</Label>
                  <select 
                    className="flex h-9 w-full rounded-md border border-neutral-200 bg-transparent px-3 py-1 text-sm shadow-sm"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  >
                    <option value="purchase">Entrada (Compra)</option>
                    <option value="waste">Salida (Merma/Desperdicio)</option>
                    <option value="adjustment">Ajuste Manual</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Fecha y Hora</Label>
                  <Input 
                    type="datetime-local" 
                    required 
                    value={formData.date} 
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })} 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Notas / Justificación</Label>
                  <Input 
                    value={formData.notes} 
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })} 
                    placeholder="Ej. Factura #1234 o Producto Vencido"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-medium">Insumos Afectados</h3>
                  <Button type="button" variant="outline" size="sm" onClick={addItem}>
                    <Plus className="w-4 h-4 mr-2" />
                    Agregar Insumo
                  </Button>
                </div>
                
                {formData.items.map((item, idx) => (
                  <div key={idx} className="flex items-end gap-4 p-4 bg-neutral-50 rounded-lg border border-neutral-200">
                    <div className="flex-1 space-y-2">
                      <Label>Insumo</Label>
                      <select 
                        className="flex h-9 w-full rounded-md border border-neutral-200 bg-white px-3 py-1 text-sm"
                        value={item.ingredient_id}
                        onChange={(e) => updateItem(idx, 'ingredient_id', parseInt(e.target.value))}
                      >
                        {ingredients.map(i => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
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
                    {formData.type === 'purchase' && (
                      <div className="flex-1 space-y-2">
                        <Label>Costo Unitario ($)</Label>
                        <Input 
                          type="number" 
                          required 
                          min="0" 
                          step="0.01"
                          value={item.unit_cost} 
                          onChange={(e) => updateItem(idx, 'unit_cost', parseFloat(e.target.value))} 
                        />
                      </div>
                    )}
                    <Button type="button" variant="destructive" onClick={() => removeItem(idx)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200">
                <Button type="button" variant="outline" onClick={() => setIsAdding(false)}>Cancelar</Button>
                <Button type="submit" disabled={formData.items.length === 0}>Registrar Movimiento</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Historial de Movimientos</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-neutral-500">
            El historial detallado estará disponible en la sección de reportes.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
