import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { AlertCircle, TrendingUp, PackageOpen } from 'lucide-react';
import { Ingredient, Sale } from '@/types';

interface DashboardStats {
  inventoryValue: number;
  lowStock: Ingredient[];
  recentSales: Sale[];
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    fetch('/api/dashboard')
      .then((res) => res.json())
      .then(setStats);
  }, []);

  if (!stats) return <div>Cargando...</div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-neutral-500">Valor del Inventario</CardTitle>
            <TrendingUp className="w-4 h-4 text-neutral-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.inventoryValue.toFixed(2)}</div>
            <p className="text-xs text-neutral-500 mt-1">Capital inmovilizado en bodega</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-neutral-500">Insumos Críticos</CardTitle>
            <AlertCircle className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.lowStock.length}</div>
            <p className="text-xs text-neutral-500 mt-1">Por debajo del stock mínimo</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Alertas de Stock</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.lowStock.length === 0 ? (
              <p className="text-sm text-neutral-500">No hay alertas de stock.</p>
            ) : (
              <div className="space-y-4">
                {stats.lowStock.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-100">
                    <div className="flex items-center gap-3">
                      <PackageOpen className="w-5 h-5 text-red-500" />
                      <div>
                        <p className="text-sm font-medium text-red-900">{item.name}</p>
                        <p className="text-xs text-red-700">
                          Stock: {item.current_stock} {item.unit} (Mínimo: {item.min_stock})
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Ventas Recientes</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.recentSales.length === 0 ? (
              <p className="text-sm text-neutral-500">No hay ventas registradas.</p>
            ) : (
              <div className="space-y-4">
                {stats.recentSales.map((sale) => (
                  <div key={sale.id} className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg border border-neutral-100">
                    <div>
                      <p className="text-sm font-medium text-neutral-900">{sale.recipe_name}</p>
                      <p className="text-xs text-neutral-500">{new Date(sale.date).toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-neutral-900">${(sale.sale_price_snapshot * sale.quantity).toFixed(2)}</p>
                      <p className="text-xs text-neutral-500">Cant: {sale.quantity}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
