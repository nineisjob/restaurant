import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label } from '@/components/ui';
import { Recipe } from '@/types';
import { ShoppingCart } from 'lucide-react';
import { format } from 'date-fns';

export default function Sales() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  
  const [formData, setFormData] = useState({
    recipe_id: 0,
    quantity: 1,
    date: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
  });

  const fetchRecipes = () => {
    fetch('/api/recipes')
      .then((res) => res.json())
      .then((data: Recipe[]) => {
        const dishes = data.filter(r => r.type === 'dish');
        setRecipes(dishes);
        if (dishes.length > 0) {
          setFormData(prev => ({ ...prev, recipe_id: dishes[0].id }));
        }
      });
  };

  useEffect(() => {
    fetchRecipes();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    setIsAdding(false);
    setFormData({ ...formData, quantity: 1, date: format(new Date(), "yyyy-MM-dd'T'HH:mm") });
    alert('Venta registrada exitosamente. El inventario ha sido descontado.');
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-neutral-900">Registro de Ventas</h1>
        <Button onClick={() => setIsAdding(!isAdding)}>
          <ShoppingCart className="w-4 h-4 mr-2" />
          Nueva Venta
        </Button>
      </div>

      {isAdding && (
        <Card>
          <CardHeader>
            <CardTitle>Registrar Venta (Explosión de Materiales)</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Plato Vendido</Label>
                  <select 
                    className="flex h-9 w-full rounded-md border border-neutral-200 bg-transparent px-3 py-1 text-sm shadow-sm"
                    value={formData.recipe_id}
                    onChange={(e) => setFormData({ ...formData, recipe_id: parseInt(e.target.value) })}
                  >
                    {recipes.map(r => <option key={r.id} value={r.id}>{r.name} (${r.sale_price.toFixed(2)})</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Cantidad</Label>
                  <Input 
                    type="number" 
                    required 
                    min="1" 
                    step="1"
                    value={formData.quantity} 
                    onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) })} 
                  />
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
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200">
                <Button type="button" variant="outline" onClick={() => setIsAdding(false)}>Cancelar</Button>
                <Button type="submit" disabled={recipes.length === 0}>Registrar Venta</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Información</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-neutral-500">
            Al registrar una venta, el sistema realiza automáticamente una "explosión de materiales", descontando del inventario todos los insumos necesarios para preparar el plato (incluyendo sub-recetas).
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
