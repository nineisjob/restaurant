import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { Ingredient, Recipe } from '@/types';

export default function Reports() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [recipeCosts, setRecipeCosts] = useState<Record<number, number>>({});

  useEffect(() => {
    fetch('/api/ingredients').then((res) => res.json()).then(setIngredients);
    fetch('/api/recipes').then((res) => res.json()).then(async (data: Recipe[]) => {
      setRecipes(data);
      const costs: Record<number, number> = {};
      for (const r of data) {
        if (r.type === 'dish') {
          const costRes = await fetch(`/api/recipes/${r.id}/cost`);
          const costData = await costRes.json();
          costs[r.id] = costData.cost;
        }
      }
      setRecipeCosts(costs);
    });
  }, []);

  const totalValue = ingredients.reduce((sum, item) => sum + (item.current_stock * item.avg_cost), 0);
  const shoppingList = ingredients.filter(item => item.current_stock <= item.min_stock);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-neutral-900">Reportes y Análisis</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Valorización de Inventario</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-neutral-900 mb-4">${totalValue.toFixed(2)}</div>
            <div className="space-y-2">
              {ingredients.map(item => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span className="text-neutral-600">{item.name} ({item.current_stock.toFixed(2)} {item.unit})</span>
                  <span className="font-medium">${(item.current_stock * item.avg_cost).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Lista de Compras Sugerida</CardTitle>
          </CardHeader>
          <CardContent>
            {shoppingList.length === 0 ? (
              <p className="text-sm text-neutral-500">No hay insumos por debajo del stock mínimo.</p>
            ) : (
              <div className="space-y-4">
                {shoppingList.map(item => (
                  <div key={item.id} className="flex justify-between items-center p-3 bg-neutral-50 rounded-lg border border-neutral-100">
                    <div>
                      <p className="text-sm font-medium text-neutral-900">{item.name}</p>
                      <p className="text-xs text-neutral-500">Stock Actual: {item.current_stock.toFixed(2)} {item.unit}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-red-600">Faltan: {(item.min_stock - item.current_stock).toFixed(2)} {item.unit}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Rentabilidad de Platos (Margen de Contribución)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-neutral-500 uppercase bg-neutral-50 border-b border-neutral-200">
                  <tr>
                    <th className="px-6 py-3">Plato</th>
                    <th className="px-6 py-3">Costo Producción</th>
                    <th className="px-6 py-3">Precio Venta</th>
                    <th className="px-6 py-3">Ganancia Neta</th>
                    <th className="px-6 py-3">Margen (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {recipes.filter(r => r.type === 'dish').map(recipe => {
                    const cost = recipeCosts[recipe.id] || 0;
                    const profit = recipe.sale_price - cost;
                    const margin = recipe.sale_price > 0 ? (profit / recipe.sale_price) * 100 : 0;
                    
                    return (
                      <tr key={recipe.id} className="bg-white border-b border-neutral-100 hover:bg-neutral-50">
                        <td className="px-6 py-4 font-medium text-neutral-900">{recipe.name}</td>
                        <td className="px-6 py-4 font-mono text-red-600">${cost.toFixed(2)}</td>
                        <td className="px-6 py-4 font-mono text-blue-600">${recipe.sale_price.toFixed(2)}</td>
                        <td className="px-6 py-4 font-mono text-green-600">${profit.toFixed(2)}</td>
                        <td className="px-6 py-4 font-mono font-bold">{margin.toFixed(1)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
