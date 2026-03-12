export interface Ingredient {
  id: number;
  name: string;
  unit: string;
  min_stock: number;
  current_stock: number;
  avg_cost: number;
}

export interface Recipe {
  id: number;
  name: string;
  type: 'dish' | 'prep';
  sale_price: number;
  items?: RecipeItem[];
}

export interface RecipeItem {
  id: number;
  recipe_id: number;
  item_type: 'ingredient' | 'recipe';
  item_id: number;
  quantity: number;
}

export interface Movement {
  id: number;
  type: 'purchase' | 'waste' | 'adjustment';
  date: string;
  notes: string;
}

export interface MovementItem {
  id: number;
  movement_id: number;
  ingredient_id: number;
  quantity: number;
  unit_cost: number;
}

export interface Sale {
  id: number;
  recipe_id: number;
  quantity: number;
  date: string;
  unit_cost_snapshot: number;
  sale_price_snapshot: number;
  recipe_name?: string;
}
