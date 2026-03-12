import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label } from '@/components/ui';
import { Ingredient } from '@/types';
import { Plus } from 'lucide-react';

export default function Ingredients() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({ name: '', unit: 'kg', min_stock: 0 });

  const fetchIngredients = () => {
    fetch('/api/ingredients')
      .then((res) => res.json())
      .then(setIngredients);
  };

  useEffect(() => {
    fetchIngredients();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/ingredients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    setIsAdding(false);
    setFormData({ name: '', unit: 'kg', min_stock: 0 });
    fetchIngredients();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-neutral-900">Catálogo de Insumos</h1>
        <Button onClick={() => setIsAdding(!isAdding)}>
          <Plus className="w-4 h-4 mr-2" />
          Nuevo Insumo
        </Button>
      </div>

      {isAdding && (
        <Card>
          <CardHeader>
            <CardTitle>Agregar Nuevo Insumo</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Nombre del Insumo</Label>
                  <Input 
                    required 
                    value={formData.name} 
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })} 
                    placeholder="Ej. Harina de Trigo"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Unidad de Medida</Label>
                  <select 
                    className="flex h-9 w-full rounded-md border border-neutral-200 bg-transparent px-3 py-1 text-sm shadow-sm"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  >
                    <option value="kg">Kilogramos (kg)</option>
                    <option value="g">Gramos (g)</option>
                    <option value="l">Litros (l)</option>
                    <option value="ml">Mililitros (ml)</option>
                    <option value="un">Unidades (un)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Stock Mínimo</Label>
                  <Input 
                    type="number" 
                    required 
                    min="0" 
                    step="0.01"
                    value={formData.min_stock} 
                    onChange={(e) => setFormData({ ...formData, min_stock: parseFloat(e.target.value) })} 
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsAdding(false)}>Cancelar</Button>
                <Button type="submit">Guardar Insumo</Button>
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
                <th className="px-6 py-3">Insumo</th>
                <th className="px-6 py-3">Unidad</th>
                <th className="px-6 py-3">Stock Actual</th>
                <th className="px-6 py-3">Stock Mínimo</th>
                <th className="px-6 py-3">Costo Promedio</th>
                <th className="px-6 py-3">Estado</th>
              </tr>
            </thead>
            <tbody>
              {ingredients.map((item) => (
                <tr key={item.id} className="bg-white border-b border-neutral-100 hover:bg-neutral-50">
                  <td className="px-6 py-4 font-medium text-neutral-900">{item.name}</td>
                  <td className="px-6 py-4">{item.unit}</td>
                  <td className="px-6 py-4 font-mono">{item.current_stock.toFixed(2)}</td>
                  <td className="px-6 py-4 font-mono">{item.min_stock.toFixed(2)}</td>
                  <td className="px-6 py-4 font-mono">${item.avg_cost.toFixed(2)}</td>
                  <td className="px-6 py-4">
                    {item.current_stock <= item.min_stock ? (
                      <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">Crítico</span>
                    ) : (
                      <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">Óptimo</span>
                    )}
                  </td>
                </tr>
              ))}
              {ingredients.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-neutral-500">
                    No hay insumos registrados.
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
