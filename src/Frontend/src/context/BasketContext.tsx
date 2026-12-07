import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { basketApi } from "../api/basketApi";
import { useAuth } from "./AuthContext";
import type { AddBasketItemRequest, BasketItem, CustomerBasket } from "../types/basket";

interface BasketContextValue {
  basket: CustomerBasket | null;
  items: BasketItem[];
  totalItems: number;
  totalPrice: number;
  isLoading: boolean;
  isMutating: boolean;
  refreshBasket: () => Promise<void>;
  addItem: (item: AddBasketItemRequest) => Promise<CustomerBasket>;
  updateQuantity: (productId: string, quantity: number) => Promise<CustomerBasket>;
  removeItem: (productId: string) => Promise<CustomerBasket>;
  clearBasket: () => Promise<void>;
}

const BasketContext = createContext<BasketContextValue | undefined>(undefined);

export function BasketProvider({ children }: { children: ReactNode }) {
  const { user, token } = useAuth();

  const [basket, setBasket] = useState<CustomerBasket | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMutating, setIsMutating] = useState(false);

  const refreshBasket = useCallback(async () => {
    if (!token) {
      setBasket(null);
      return;
    }

    setIsLoading(true);
    try {
      const data = await basketApi.getBasket();
      setBasket(data);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!user || !token) {
      setBasket(null);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);

    basketApi
      .getBasket(controller.signal)
      .then(setBasket)
      .catch(() => {
        // Sepet başlangıçta alınamazsa boş durum korunur; kullanıcı aksiyonunda tekrar denenir.
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [user, token]);

  const addItem = useCallback(async (item: AddBasketItemRequest) => {
    setIsMutating(true);
    try {
      const updated = await basketApi.addItem(item);
      setBasket(updated);
      return updated;
    } finally {
      setIsMutating(false);
    }
  }, []);

  const updateQuantity = useCallback(async (productId: string, quantity: number) => {
    setIsMutating(true);
    try {
      const updated = await basketApi.updateItemQuantity({ productId, quantity });
      setBasket(updated);
      return updated;
    } finally {
      setIsMutating(false);
    }
  }, []);

  const removeItem = useCallback(async (productId: string) => {
    setIsMutating(true);
    try {
      const updated = await basketApi.removeItem(productId);
      setBasket(updated);
      return updated;
    } finally {
      setIsMutating(false);
    }
  }, []);

  const clearBasket = useCallback(async () => {
    setIsMutating(true);
    try {
      const cleared = await basketApi.clearBasket();
      setBasket(cleared);
    } finally {
      setIsMutating(false);
    }
  }, []);

  const items = basket?.items ?? [];
  const totalItems = basket?.totalItems ?? 0;
  const totalPrice = basket?.totalPrice ?? 0;

  return (
    <BasketContext.Provider
      value={{
        basket,
        items,
        totalItems,
        totalPrice,
        isLoading,
        isMutating,
        refreshBasket,
        addItem,
        updateQuantity,
        removeItem,
        clearBasket,
      }}
    >
      {children}
    </BasketContext.Provider>
  );
}

export function useBasket(): BasketContextValue {
  const ctx = useContext(BasketContext);
  if (!ctx) {
    throw new Error("useBasket yalnızca BasketProvider içinde kullanılabilir.");
  }
  return ctx;
}
