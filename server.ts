import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize SQLite Database
const db = new Database('restaurant.db');

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Schema Initialization
db.exec(`
  CREATE TABLE IF NOT EXISTS ingredients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    unit TEXT NOT NULL,
    min_stock REAL NOT NULL DEFAULT 0,
    current_stock REAL NOT NULL DEFAULT 0,
    avg_cost REAL NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS recipes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL, -- 'dish' or 'prep'
    sale_price REAL NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS recipe_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipe_id INTEGER NOT NULL,
    item_type TEXT NOT NULL, -- 'ingredient' or 'recipe'
    item_id INTEGER NOT NULL,
    quantity REAL NOT NULL,
    FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL, -- 'purchase', 'waste', 'adjustment'
    date TEXT NOT NULL,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS movement_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    movement_id INTEGER NOT NULL,
    ingredient_id INTEGER NOT NULL,
    quantity REAL NOT NULL,
    unit_cost REAL NOT NULL,
    FOREIGN KEY (movement_id) REFERENCES movements(id) ON DELETE CASCADE,
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
  );

  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipe_id INTEGER NOT NULL,
    quantity REAL NOT NULL,
    date TEXT NOT NULL,
    unit_cost_snapshot REAL NOT NULL,
    sale_price_snapshot REAL NOT NULL,
    FOREIGN KEY (recipe_id) REFERENCES recipes(id)
  );
`);

// --- API ROUTES ---

// Ingredients
app.get('/api/ingredients', (req, res) => {
  const ingredients = db.prepare('SELECT * FROM ingredients').all();
  res.json(ingredients);
});

app.post('/api/ingredients', (req, res) => {
  const { name, unit, min_stock } = req.body;
  const stmt = db.prepare('INSERT INTO ingredients (name, unit, min_stock) VALUES (?, ?, ?)');
  const info = stmt.run(name, unit, min_stock || 0);
  res.json({ id: info.lastInsertRowid });
});

app.put('/api/ingredients/:id', (req, res) => {
  const { name, unit, min_stock } = req.body;
  const stmt = db.prepare('UPDATE ingredients SET name = ?, unit = ?, min_stock = ? WHERE id = ?');
  stmt.run(name, unit, min_stock, req.params.id);
  res.json({ success: true });
});

// Recipes
app.get('/api/recipes', (req, res) => {
  const recipes = db.prepare('SELECT * FROM recipes').all();
  res.json(recipes);
});

app.get('/api/recipes/:id', (req, res) => {
  const recipe = db.prepare('SELECT * FROM recipes WHERE id = ?').get(req.params.id);
  if (!recipe) return res.status(404).json({ error: 'Recipe not found' });
  
  const items = db.prepare('SELECT * FROM recipe_items WHERE recipe_id = ?').all(recipe.id);
  res.json({ ...recipe, items });
});

app.post('/api/recipes', (req, res) => {
  const { name, type, sale_price, items } = req.body;
  
  const transaction = db.transaction(() => {
    const stmt = db.prepare('INSERT INTO recipes (name, type, sale_price) VALUES (?, ?, ?)');
    const info = stmt.run(name, type, sale_price || 0);
    const recipeId = info.lastInsertRowid;
    
    const insertItem = db.prepare('INSERT INTO recipe_items (recipe_id, item_type, item_id, quantity) VALUES (?, ?, ?, ?)');
    for (const item of items) {
      insertItem.run(recipeId, item.item_type, item.item_id, item.quantity);
    }
    return recipeId;
  });
  
  try {
    const id = transaction();
    res.json({ id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helper: Explode Recipe (Calculate total ingredients needed for a recipe)
function explodeRecipe(recipeId: number, multiplier = 1): { ingredient_id: number; quantity: number }[] {
  const items = db.prepare('SELECT * FROM recipe_items WHERE recipe_id = ?').all(recipeId) as any[];
  let ingredients: { ingredient_id: number; quantity: number }[] = [];
  
  for (const item of items) {
    if (item.item_type === 'ingredient') {
      ingredients.push({
        ingredient_id: item.item_id,
        quantity: item.quantity * multiplier
      });
    } else if (item.item_type === 'recipe') {
      // Sub-recipe
      const subIngredients = explodeRecipe(item.item_id, item.quantity * multiplier);
      ingredients = ingredients.concat(subIngredients);
    }
  }
  
  // Aggregate duplicates
  const aggregated: Record<number, number> = {};
  for (const ing of ingredients) {
    if (!aggregated[ing.ingredient_id]) aggregated[ing.ingredient_id] = 0;
    aggregated[ing.ingredient_id] += ing.quantity;
  }
  
  return Object.entries(aggregated).map(([id, qty]) => ({
    ingredient_id: parseInt(id),
    quantity: qty
  }));
}

// Calculate Recipe Cost
app.get('/api/recipes/:id/cost', (req, res) => {
  const ingredientsNeeded = explodeRecipe(parseInt(req.params.id));
  let totalCost = 0;
  
  for (const ing of ingredientsNeeded) {
    const ingredient = db.prepare('SELECT avg_cost FROM ingredients WHERE id = ?').get(ing.ingredient_id) as { avg_cost: number } | undefined;
    if (ingredient) {
      totalCost += ingredient.avg_cost * ing.quantity;
    }
  }
  
  res.json({ cost: totalCost });
});

// Movements (Purchases, Waste)
app.post('/api/movements', (req, res) => {
  const { type, date, notes, items } = req.body;
  
  const transaction = db.transaction(() => {
    const stmt = db.prepare('INSERT INTO movements (type, date, notes) VALUES (?, ?, ?)');
    const info = stmt.run(type, date, notes);
    const movementId = info.lastInsertRowid;
    
    const insertItem = db.prepare('INSERT INTO movement_items (movement_id, ingredient_id, quantity, unit_cost) VALUES (?, ?, ?, ?)');
    const updateIngredient = db.prepare('UPDATE ingredients SET current_stock = ?, avg_cost = ? WHERE id = ?');
    const getIngredient = db.prepare('SELECT current_stock, avg_cost FROM ingredients WHERE id = ?');
    
    for (const item of items) {
      insertItem.run(movementId, item.ingredient_id, item.quantity, item.unit_cost || 0);
      
      const ing = getIngredient.get(item.ingredient_id) as { current_stock: number; avg_cost: number };
      let newStock = ing.current_stock;
      let newAvgCost = ing.avg_cost;
      
      if (type === 'purchase') {
        // Calculate new average cost
        const totalValueOld = ing.current_stock * ing.avg_cost;
        const totalValueNew = item.quantity * item.unit_cost;
        newStock = ing.current_stock + item.quantity;
        newAvgCost = newStock > 0 ? (totalValueOld + totalValueNew) / newStock : 0;
      } else if (type === 'waste' || type === 'adjustment') {
        // Waste/Adjustment reduces stock, doesn't change avg cost
        newStock = ing.current_stock - item.quantity; // item.quantity should be positive in request
      }
      
      updateIngredient.run(newStock, newAvgCost, item.ingredient_id);
    }
    return movementId;
  });
  
  try {
    const id = transaction();
    res.json({ id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Sales
app.post('/api/sales', (req, res) => {
  const { recipe_id, quantity, date } = req.body;
  
  const transaction = db.transaction(() => {
    // 1. Get recipe info
    const recipe = db.prepare('SELECT sale_price FROM recipes WHERE id = ?').get(recipe_id) as { sale_price: number } | undefined;
    if (!recipe) throw new Error('Recipe not found');
    
    // 2. Explode recipe to get ingredients needed
    const ingredientsNeeded = explodeRecipe(recipe_id, quantity);
    
    // 3. Calculate total cost and update inventory
    let totalCost = 0;
    const updateIngredient = db.prepare('UPDATE ingredients SET current_stock = current_stock - ? WHERE id = ?');
    
    for (const ing of ingredientsNeeded) {
      const ingredient = db.prepare('SELECT avg_cost FROM ingredients WHERE id = ?').get(ing.ingredient_id) as { avg_cost: number } | undefined;
      if (ingredient) {
        totalCost += ingredient.avg_cost * ing.quantity;
        updateIngredient.run(ing.quantity, ing.ingredient_id);
      }
    }
    
    // 4. Record sale
    const unitCost = quantity > 0 ? totalCost / quantity : 0;
    const stmt = db.prepare('INSERT INTO sales (recipe_id, quantity, date, unit_cost_snapshot, sale_price_snapshot) VALUES (?, ?, ?, ?, ?)');
    const info = stmt.run(recipe_id, quantity, date, unitCost, recipe.sale_price);
    
    return info.lastInsertRowid;
  });
  
  try {
    const id = transaction();
    res.json({ id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Dashboard Stats
app.get('/api/dashboard', (req, res) => {
  // Total Inventory Value
  const inventoryValue = (db.prepare('SELECT SUM(current_stock * avg_cost) as total FROM ingredients WHERE current_stock > 0').get() as { total: number | null }).total || 0;
  
  // Low Stock Items
  const lowStock = db.prepare('SELECT * FROM ingredients WHERE current_stock <= min_stock').all();
  
  // Recent Sales (last 10)
  const recentSales = db.prepare(`
    SELECT s.*, r.name as recipe_name 
    FROM sales s 
    JOIN recipes r ON s.recipe_id = r.id 
    ORDER BY s.date DESC LIMIT 10
  `).all();
  
  res.json({
    inventoryValue,
    lowStock,
    recentSales
  });
});


async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
