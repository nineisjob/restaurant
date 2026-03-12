import { Link, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, Utensils, Package, ArrowRightLeft, ShoppingCart, FileText } from 'lucide-react';
import { clsx } from 'clsx';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Insumos', href: '/ingredients', icon: Package },
  { name: 'Recetas', href: '/recipes', icon: Utensils },
  { name: 'Movimientos', href: '/movements', icon: ArrowRightLeft },
  { name: 'Ventas', href: '/sales', icon: ShoppingCart },
  { name: 'Reportes', href: '/reports', icon: FileText },
];

export default function Layout() {
  const location = useLocation();

  return (
    <div className="flex h-screen bg-neutral-100">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-neutral-200 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-neutral-200">
          <h1 className="text-xl font-bold text-neutral-900">Restaurante-Core</h1>
        </div>
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-3">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <li key={item.name}>
                  <Link
                    to={item.href}
                    className={clsx(
                      'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-neutral-900 text-white'
                        : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                    )}
                  >
                    <item.icon className={clsx('w-5 h-5', isActive ? 'text-white' : 'text-neutral-400')} />
                    {item.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-neutral-200 flex items-center px-8">
          <h2 className="text-lg font-medium text-neutral-800">
            {navigation.find((n) => n.href === location.pathname)?.name || 'Restaurante-Core'}
          </h2>
        </header>
        <main className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
