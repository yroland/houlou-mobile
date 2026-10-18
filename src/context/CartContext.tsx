import React, { createContext, useState, useContext } from 'react';

type CartItem = {
  id: number;
  name: string;
  price: string;
  quantity: number;
  image: string;
};

type CartContextType = {
  items: CartItem[];
  addToCart: (product: any) => void;
  removeFromCart: (id: number) => void;
  updateQuantity: (id: number, change: number) => void;
  clearCart: () => void;  // ✅ NOUVEAU
  getTotalPrice: () => number;
  getItemCount: () => number;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const addToCart = (product: any) => {
    console.log("➕ Ajout au panier:", product.nom, "ID:", product.id);
    setItems(current => {
      const existingIndex = current.findIndex(item => item.id === product.id);
      
      if (existingIndex !== -1) {
        const updated = [...current];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + 1
        };
        return updated;
      } else {
        return [...current, {
          id: product.id,
          name: product.nom,
          price: product.prix,
          quantity: 1,
          image: product.image
        }];
      }
    });
  };

  const removeFromCart = (id: number) => {
    console.log("🗑️ Suppression de l'ID:", id);
    setItems(current => current.filter(item => item.id !== id));
  };

  const updateQuantity = (id: number, change: number) => {
    console.log("🔄 Changement quantité pour ID:", id, "changement:", change);
    setItems(current =>
      current.map(item => {
        if (item.id === id) {
          const newQty = item.quantity + change;
          if (newQty <= 0) return null;
          return { ...item, quantity: newQty };
        }
        return item;
      }).filter(Boolean) as CartItem[]
    );
  };

  // ✅ NOUVELLE FONCTION : vider complètement le panier
  const clearCart = () => {
    console.log("🧹 Vidage complet du panier");
    setItems([]);
  };

  const getTotalPrice = () => {
    return items.reduce((total, item) => {
      const priceNum = parseInt(item.price.replace(/[^0-9]/g, ''), 10);
      return total + (priceNum * item.quantity);
    }, 0);
  };

  const getItemCount = () => {
    return items.reduce((count, item) => count + item.quantity, 0);
  };

  return (
    <CartContext.Provider value={{
      items,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,  // ✅ Exposé
      getTotalPrice,
      getItemCount
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}