import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  BUILDINGS,
  BUSINESS_CONFIG,
  CATEGORIES,
  COUPONS,
  DEFAULT_INITIAL_ORDERS,
  DEFAULT_QR_CODES,
  DEFAULT_SAVED_ADDRESSES,
  DEFAULT_SMART_COMBOS,
  PRODUCTS,
} from '@/data/catalog'
import {
  computeWorkloadAdjustedEstimate,
  DEFAULT_DELIVERY_SLOTS,
  isSlotAvailableForOrder,
} from '@/lib/capacity'
import { canTransitionOrderStatus } from '@/lib/order-lifecycle'
import { calculateCartTotals, roundCurrency } from '@/lib/pricing'
import { calculateCustomComboPrice } from '@/lib/recommendations'
import {
  OrderingContext,
  type OrderingContextValue,
} from '@/context/ordering-context'
import type {
  Building,
  CartItem,
  Coupon,
  DeliveryMode,
  DeliverySlot,
  FoodCategory,
  OrderRecord,
  OrderStatus,
  Product,
  QrCodeEntry,
  SavedOfficeAddress,
  SelectedCustomization,
  SmartCombo,
} from '@/types/ordering'

const KEYS = {
  products: 'aetherbite-products-v1',
  categories: 'aetherbite-categories-v1',
  buildings: 'aetherbite-buildings-v1',
  businessConfig: 'aetherbite-business-config-v1',
  deliverySlots: 'aetherbite-delivery-slots-v1',
  qrCodes: 'aetherbite-qr-codes-v1',
  activeQr: 'aetherbite-active-qr-v1',
  combos: 'aetherbite-combos-v1',
  coupons: 'aetherbite-coupons-v1',
  cart: 'aetherbite-cart-v1',
  favourites: 'aetherbite-favourites-v1',
  addresses: 'aetherbite-addresses-v1',
  selectedAddress: 'aetherbite-selected-address-v1',
  selectedBuilding: 'aetherbite-selected-building-v1',
  coupon: 'aetherbite-coupon-v1',
  orders: 'aetherbite-orders-v1',
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage errors
  }
}

function buildCartItemKey(
  productId: string,
  customizations: SelectedCustomization[],
  instructions: string,
): string {
  const customKey = customizations
    .map((c) => `${c.groupId}:${c.optionId}`)
    .sort()
    .join('|')
  return `${productId}::${customKey}::${instructions.trim()}`
}

export function OrderingProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(() => {
    const stored = readJson<Product[]>(KEYS.products, PRODUCTS)
    const normalized = stored.map((item) => {
      const seed = PRODUCTS.find((p) => p.id === item.id)
      const normalizedUrl = item.imageUrl?.endsWith('.jpg')
        ? item.imageUrl.replace(/\.jpg$/, '.png')
        : item.imageUrl
      if (!seed) {
        return normalizedUrl ? { ...item, imageUrl: normalizedUrl } : item
      }
      const genericFallbacks = new Set([
        '/images/masala-chai.png',
        '/images/hot-coffee.png',
        '/images/croissant-cold-brew.png',
        '/images/maggi.png',
        '/images/samosa.png',
        '/images/poha-omelette.png',
        '/images/sourdough-melt.png',
        '/images/hero-burger.png',
        '/images/patties.png',
        '/images/pasta.png',
        '/images/momos.png',
        '/images/noodles.png',
        '/images/fried-rice.png',
        '/images/wrap-roll.png',
        '/images/shakes.png',
        '/images/vada-pav.png',
        '/images/fruit-salad.png',
        '/images/veg-grill-sandwich.png',
        '/images/chai-plus-bun-maska-combo.png',
        '/images/chai-plus-maggi-combo.png',
        '/images/cold-coffee-plus-burger-combo.png',
      ])
      const shouldUpgrade =
        Boolean(seed.imageUrl && seed.imageUrl !== normalizedUrl) &&
        (!normalizedUrl || genericFallbacks.has(normalizedUrl))
      return {
        ...item,
        imageUrl: shouldUpgrade ? seed.imageUrl : normalizedUrl || seed.imageUrl,
        secondaryImageUrl: seed.secondaryImageUrl ?? item.secondaryImageUrl,
        imageEmoji: seed.imageEmoji,
      }
    })
    const existingIds = new Set(normalized.map((p) => p.id))
    const missingSeeds = PRODUCTS.filter((p) => !existingIds.has(p.id))
    return missingSeeds.length > 0 ? [...normalized, ...missingSeeds] : normalized
  })
  const [categories, setCategories] = useState<FoodCategory[]>(() => {
    const stored = readJson<FoodCategory[]>(KEYS.categories, CATEGORIES)
    const existingIds = new Set(stored.map((c) => c.id))
    const missingCats = CATEGORIES.filter((c) => !existingIds.has(c.id))
    return missingCats.length > 0 ? [...stored, ...missingCats] : stored
  })
  const [buildings, setBuildings] = useState<Building[]>(() =>
    readJson(KEYS.buildings, BUILDINGS),
  )
  const [businessConfig, setBusinessConfig] = useState(() => {
    const merged = {
      ...BUSINESS_CONFIG,
      ...readJson(KEYS.businessConfig, BUSINESS_CONFIG),
    }
    if (merged.heroImageUrl?.endsWith('.jpg')) {
      merged.heroImageUrl = merged.heroImageUrl.replace(/\.jpg$/, '.png')
    }
    if (merged.brandName === 'AetherBite Corporate Kitchen') {
      merged.brandName = 'Chahshala Corporate Kitchen'
    }
    if (merged.supportEmail === 'desk-support@aetherbite.in') {
      merged.supportEmail = 'desk-support@chahshala.in'
    }
    return merged
  })
  const [cartItems, setCartItems] = useState<CartItem[]>(() => readJson(KEYS.cart, []))
  const [favouriteIds, setFavouriteIds] = useState<string[]>(() =>
    readJson(KEYS.favourites, ['prod-101', 'prod-105']),
  )
  const [savedAddresses, setSavedAddresses] = useState<SavedOfficeAddress[]>(() =>
    readJson(KEYS.addresses, DEFAULT_SAVED_ADDRESSES),
  )
  const [selectedAddressId, setSelectedAddressId] = useState<string>(() =>
    readJson(KEYS.selectedAddress, DEFAULT_SAVED_ADDRESSES[0].id),
  )
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>(() =>
    readJson(KEYS.selectedBuilding, BUILDINGS[0].id),
  )
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>('desk')
  const [couponCode, setCouponCode] = useState<string | null>(() =>
    readJson(KEYS.coupon, null),
  )
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readJson(KEYS.orders, DEFAULT_INITIAL_ORDERS),
  )
  const [qrCodes, setQrCodes] = useState<QrCodeEntry[]>(() =>
    readJson(KEYS.qrCodes, DEFAULT_QR_CODES),
  )
  const [activeQrCode, setActiveQrCode] = useState<QrCodeEntry | null>(() =>
    readJson<QrCodeEntry | null>(KEYS.activeQr, null),
  )
  const [combos, setCombos] = useState<SmartCombo[]>(() =>
    readJson(KEYS.combos, DEFAULT_SMART_COMBOS),
  )
  const [coupons, setCoupons] = useState<Coupon[]>(() =>
    readJson(KEYS.coupons, COUPONS),
  )
  const [deliverySlots, setDeliverySlots] = useState<DeliverySlot[]>(() =>
    readJson(KEYS.deliverySlots, DEFAULT_DELIVERY_SLOTS),
  )
  const [isCartOpen, setCartOpen] = useState(false)

  useEffect(() => writeJson(KEYS.products, products), [products])
  useEffect(() => writeJson(KEYS.categories, categories), [categories])
  useEffect(() => writeJson(KEYS.buildings, buildings), [buildings])
  useEffect(() => writeJson(KEYS.businessConfig, businessConfig), [businessConfig])
  useEffect(() => writeJson(KEYS.deliverySlots, deliverySlots), [deliverySlots])
  useEffect(() => writeJson(KEYS.qrCodes, qrCodes), [qrCodes])
  useEffect(() => writeJson(KEYS.activeQr, activeQrCode), [activeQrCode])
  useEffect(() => writeJson(KEYS.combos, combos), [combos])
  useEffect(() => writeJson(KEYS.coupons, coupons), [coupons])
  useEffect(() => writeJson(KEYS.cart, cartItems), [cartItems])
  useEffect(() => writeJson(KEYS.favourites, favouriteIds), [favouriteIds])
  useEffect(() => writeJson(KEYS.addresses, savedAddresses), [savedAddresses])
  useEffect(() => writeJson(KEYS.selectedAddress, selectedAddressId), [selectedAddressId])
  useEffect(() => writeJson(KEYS.selectedBuilding, selectedBuildingId), [selectedBuildingId])
  useEffect(() => writeJson(KEYS.coupon, couponCode), [couponCode])
  useEffect(() => writeJson(KEYS.orders, orders), [orders])

  const selectedBuilding = useMemo(
    () => buildings.find((b) => b.id === selectedBuildingId) ?? buildings[0],
    [buildings, selectedBuildingId],
  )

  const totals = useMemo(
    () =>
      calculateCartTotals({
        items: cartItems,
        couponCode,
        coupons,
        building: selectedBuilding,
        deliveryMode,
        minimumOrderAmount: businessConfig.minimumOrderAmount,
        taxRatePercent: businessConfig.taxRatePercent,
      }),
    [cartItems, couponCode, coupons, selectedBuilding, deliveryMode, businessConfig],
  )

  const addToCart = useCallback<OrderingContextValue['addToCart']>((product, options) => {
    if (!product.isAvailable || product.stockQuantity <= 0) {
      return
    }
    const quantity = Math.max(1, options?.quantity ?? 1)
    const selectedCustomizations = options?.selectedCustomizations ?? []
    const specialInstructions = options?.specialInstructions?.trim() ?? ''
    const customizationDelta = selectedCustomizations.reduce((s, c) => s + c.priceDelta, 0)
    const unitEffectivePrice = product.discountedPrice ?? product.price
    const cartItemId = buildCartItemKey(product.id, selectedCustomizations, specialInstructions)

    setCartItems((prev) => {
      const existing = prev.find((item) => item.cartItemId === cartItemId)
      if (existing) {
        return prev.map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + quantity }
            : item,
        )
      }
      const nextItem: CartItem = {
        cartItemId,
        productId: product.id,
        productName: product.name,
        categoryName: product.categoryName,
        dietaryType: product.dietaryType,
        unitBasePrice: product.price,
        unitEffectivePrice,
        customizationDelta,
        quantity,
        prepTimeMinutes: product.prepTimeMinutes,
        selectedCustomizations,
        specialInstructions,
        imageGradient: product.imageGradient,
        imageEmoji: product.imageEmoji,
        imageUrl: product.imageUrl,
      }
      return [...prev, nextItem]
    })
  }, [])

  const removeFromCart = useCallback((cartItemId: string) => {
    setCartItems((prev) => prev.filter((item) => item.cartItemId !== cartItemId))
  }, [])

  const updateQuantity = useCallback((cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      setCartItems((prev) => prev.filter((item) => item.cartItemId !== cartItemId))
      return
    }
    setCartItems((prev) =>
      prev.map((item) => (item.cartItemId === cartItemId ? { ...item, quantity } : item)),
    )
  }, [])

  const clearCart = useCallback(() => {
    setCartItems([])
    setCouponCode(null)
  }, [])

  const toggleFavourite = useCallback((productId: string) => {
    setFavouriteIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    )
  }, [])

  const applyCoupon = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase()
      if (!normalized) {
        return { ok: false, message: 'Enter a coupon code first.' }
      }
      const check = calculateCartTotals({
        items: cartItems,
        couponCode: normalized,
        coupons,
        building: selectedBuilding,
        deliveryMode,
        minimumOrderAmount: businessConfig.minimumOrderAmount,
        taxRatePercent: businessConfig.taxRatePercent,
      })
      if (check.couponError) {
        return { ok: false, message: check.couponError }
      }
      setCouponCode(normalized)
      return {
        ok: true,
        message: `Coupon ${normalized} applied! You save ₹${check.discountAmount}.`,
      }
    },
    [cartItems, coupons, selectedBuilding, deliveryMode, businessConfig],
  )

  const removeCoupon = useCallback(() => {
    setCouponCode(null)
  }, [])

  const selectAddress = useCallback(
    (addressId: string) => {
      const match = savedAddresses.find((a) => a.id === addressId)
      if (!match) return
      setSelectedAddressId(match.id)
      setSelectedBuildingId(match.buildingId)
      setDeliveryMode(match.deliveryMode)
    },
    [savedAddresses],
  )

  const selectBuildingId = useCallback((buildingId: string) => {
    setSelectedBuildingId(buildingId)
  }, [])

  const saveOfficeAddress = useCallback((address: Omit<SavedOfficeAddress, 'id'>) => {
    const newAddr: SavedOfficeAddress = {
      ...address,
      id: `addr-${Date.now()}`,
    }
    setSavedAddresses((prev) => [newAddr, ...prev])
    setSelectedAddressId(newAddr.id)
    setSelectedBuildingId(newAddr.buildingId)
    setDeliveryMode(newAddr.deliveryMode)
    return newAddr
  }, [])

  const deleteSavedAddress = useCallback((addressId: string) => {
    setSavedAddresses((prev) => prev.filter((a) => a.id !== addressId))
  }, [])

  const reorderFromOrder = useCallback(
    (order: OrderRecord) => {
      let addedCount = 0
      const skippedNames: string[] = []
      for (const item of order.items) {
        const prod = products.find((p) => p.id === item.productId)
        if (!prod || !prod.isAvailable || prod.stockQuantity <= 0) {
          skippedNames.push(item.productName)
          continue
        }
        addToCart(prod, {
          quantity: item.quantity,
          specialInstructions: item.specialInstructions,
        })
        addedCount += 1
      }
      if (addedCount > 0) {
        setCartOpen(true)
      }
      return { addedCount, skippedNames }
    },
    [addToCart, products],
  )

  const placeOrder = useCallback<OrderingContextValue['placeOrder']>(
    (submission) => {
      if (businessConfig.isOrderingPaused) {
        return { ok: false, error: 'Ordering is currently paused by kitchen admin.' }
      }
      if (cartItems.length === 0) {
        return { ok: false, error: 'Your cart is empty.' }
      }

      for (const item of cartItems) {
        const product = products.find((p) => p.id === item.productId)
        if (!product || !product.isAvailable || product.stockQuantity < item.quantity) {
          return {
            ok: false,
            error: `"${item.productName}" is currently unavailable or insufficient in stock.`,
          }
        }
      }

      const building = buildings.find((b) => b.id === submission.buildingId)
      if (!building) {
        return { ok: false, error: 'Please select a valid office building.' }
      }
      if (submission.deliveryMode !== 'pickup' && !building.isDeliveryAvailable) {
        return {
          ok: false,
          error: `Delivery to ${building.name} is temporarily unavailable. Switch building or choose Self Pickup.`,
        }
      }

      const finalTotals = calculateCartTotals({
        items: cartItems,
        couponCode,
        coupons,
        building,
        deliveryMode: submission.deliveryMode,
        minimumOrderAmount: businessConfig.minimumOrderAmount,
        taxRatePercent: businessConfig.taxRatePercent,
      })

      if (!finalTotals.meetsMinimumOrder) {
        return {
          ok: false,
          error: `Minimum order of ₹${finalTotals.minimumOrderAmount} is required (add ₹${finalTotals.shortfallForMinOrder} more).`,
        }
      }

      const slotId = submission.deliverySlotId ?? deliverySlots[0]?.id
      const chosenSlot = deliverySlots.find((s) => s.id === slotId)
      if (chosenSlot && !isSlotAvailableForOrder(chosenSlot)) {
        return {
          ok: false,
          error: `Selected slot "${chosenSlot.label}" is full. Choose another slot or request admin capacity override.`,
        }
      }

      if (submission.saveAddressLabel?.trim()) {
        saveOfficeAddress({
          label: submission.saveAddressLabel.trim(),
          buildingId: building.id,
          buildingName: building.name,
          towerName: building.towerName,
          floorNumber: submission.floorNumber,
          officeNumber: submission.officeNumber,
          companyName: submission.companyName,
          customerName: submission.customerName,
          phoneNumber: submission.phoneNumber,
          deliveryInstructions: submission.deliveryInstructions,
          deliveryMode: submission.deliveryMode,
        })
      }

      const activeKitchenOrdersCount = orders.filter((o) =>
        ['Order Placed', 'Order Accepted', 'Preparing'].includes(o.status),
      ).length
      const workloadEstimate = computeWorkloadAdjustedEstimate({
        basePrepMinutes: finalTotals.estimatedPrepMinutes,
        totalItemCount: finalTotals.itemCount,
        activeKitchenOrdersCount,
        transitMinutes:
          submission.deliveryMode === 'pickup' ? 0 : building.estimatedTransitMinutes,
      })

      const nowIso = new Date().toISOString()
      const orderId = `AB-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`
      const order: OrderRecord = {
        id: orderId,
        createdAt: nowIso,
        status: 'Order Placed',
        items: cartItems.map((item) => {
          const unitPrice = roundCurrency(item.unitEffectivePrice + item.customizationDelta)
          return {
            productId: item.productId,
            productName: item.productName,
            quantity: item.quantity,
            unitPrice,
            lineTotal: roundCurrency(unitPrice * item.quantity),
            customizationsSummary: item.selectedCustomizations
              .map((c) => c.optionLabel)
              .join(', '),
            specialInstructions: item.specialInstructions,
          }
        }),
        subtotal: finalTotals.subtotal,
        discountAmount: finalTotals.discountAmount,
        couponCode: finalTotals.appliedCoupon?.code ?? null,
        deliveryFee: finalTotals.deliveryFee,
        taxAmount: finalTotals.taxAmount,
        totalAmount: finalTotals.totalAmount,
        paymentMethod: submission.paymentMethod,
        deliveryMode: submission.deliveryMode,
        deliverySlotId: chosenSlot?.id,
        qrCode: activeQrCode?.code,
        address: {
          buildingName: building.name,
          towerName: building.towerName,
          floorNumber: submission.floorNumber,
          officeNumber: submission.officeNumber,
          companyName: submission.companyName,
          customerName: submission.customerName,
          phoneNumber: submission.phoneNumber,
          deliveryInstructions: submission.deliveryInstructions,
        },
        estimatedPrepMinutes: workloadEstimate.estimatedPrepMinutes,
        estimatedDeliveryMinutes: workloadEstimate.estimatedDeliveryMinutes,
        statusHistory: [
          {
            previousStatus: null,
            newStatus: 'Order Placed',
            changedAt: nowIso,
            changedBy: submission.customerName,
            note: 'Order submitted via checkout',
          },
        ],
      }

      // Deduct stock transactionally in client state
      setProducts((prev) =>
        prev.map((prod) => {
          const orderedQty = cartItems
            .filter((ci) => ci.productId === prod.id)
            .reduce((sum, ci) => sum + ci.quantity, 0)
          if (orderedQty === 0) return prod
          const remaining = Math.max(0, prod.stockQuantity - orderedQty)
          return {
            ...prod,
            stockQuantity: remaining,
            isAvailable: remaining > 0 ? prod.isAvailable : false,
          }
        }),
      )

      setOrders((prev) => [order, ...prev])
      if (chosenSlot) {
        setDeliverySlots((prev) =>
          prev.map((s) =>
            s.id === chosenSlot.id ? { ...s, bookedCount: s.bookedCount + 1 } : s,
          ),
        )
      }
      if (activeQrCode) {
        setQrCodes((prev) =>
          prev.map((q) =>
            q.id === activeQrCode.id
              ? {
                  ...q,
                  orderCount: q.orderCount + 1,
                  revenueTotal: roundCurrency(q.revenueTotal + order.totalAmount),
                }
              : q,
          ),
        )
      }
      setCartItems([])
      setCouponCode(null)

      return { ok: true, order }
    },
    [
      activeQrCode,
      buildings,
      businessConfig,
      cartItems,
      couponCode,
      coupons,
      deliverySlots,
      orders,
      products,
      saveOfficeAddress,
    ],
  )

  // --------------------------------------------------------------------------
  // Phase 4 Admin Operations
  // --------------------------------------------------------------------------
  const updateOrderStatus = useCallback(
    (orderId: string, nextStatus: OrderStatus, actor = 'Admin Desk', note = '') => {
      const target = orders.find((o) => o.id === orderId)
      if (!target) {
        return { ok: false, error: 'Order not found.' }
      }
      if (!canTransitionOrderStatus(target.status, nextStatus)) {
        return {
          ok: false,
          error: `Invalid transition from "${target.status}" to "${nextStatus}".`,
        }
      }

      const nowIso = new Date().toISOString()
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o
          const history = o.statusHistory ?? []
          return {
            ...o,
            status: nextStatus,
            statusHistory: [
              ...history,
              {
                previousStatus: o.status,
                newStatus: nextStatus,
                changedAt: nowIso,
                changedBy: actor,
                note,
              },
            ],
          }
        }),
      )

      // Restore stock on cancellation / rejection (Business Rule #26)
      if (nextStatus === 'Cancelled' || nextStatus === 'Rejected') {
        setProducts((prev) =>
          prev.map((prod) => {
            const restoreQty = target.items
              .filter((item) => item.productId === prod.id)
              .reduce((sum, item) => sum + item.quantity, 0)
            if (restoreQty === 0) return prod
            const updatedStock = prod.stockQuantity + restoreQty
            return {
              ...prod,
              stockQuantity: updatedStock,
              isAvailable: updatedStock > 0 ? true : prod.isAvailable,
            }
          }),
        )
      }

      return { ok: true }
    },
    [orders],
  )

  const updateOrderEstimate = useCallback(
    (orderId: string, estimatedPrepMinutes: number, estimatedDeliveryMinutes: number) => {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                estimatedPrepMinutes: Math.max(1, estimatedPrepMinutes),
                estimatedDeliveryMinutes: Math.max(1, estimatedDeliveryMinutes),
              }
            : o,
        ),
      )
    },
    [],
  )

  const assignDeliveryStaff = useCallback((orderId: string, staffName: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, assignedDeliveryStaff: staffName } : o)),
    )
  }, [])

  const upsertProduct = useCallback((product: Product) => {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === product.id)
      if (exists) {
        return prev.map((p) => (p.id === product.id ? product : p))
      }
      return [product, ...prev]
    })
  }, [])

  const deleteProduct = useCallback((productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId))
  }, [])

  const toggleProductAvailability = useCallback((productId: string) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, isAvailable: !p.isAvailable } : p,
      ),
    )
  }, [])

  const upsertCategory = useCallback((category: FoodCategory) => {
    setCategories((prev) => {
      const exists = prev.some((c) => c.id === category.id)
      if (exists) {
        return prev.map((c) => (c.id === category.id ? category : c))
      }
      return [...prev, category].sort((a, b) => a.displayOrder - b.displayOrder)
    })
  }, [])

  const deleteCategory = useCallback(
    (categoryId: string) => {
      const target = categories.find((c) => c.id === categoryId)
      if (!target) return { ok: false, error: 'Category not found.' }
      const inUse = products.some((p) => p.categorySlug === target.slug)
      if (inUse) {
        return {
          ok: false,
          error: `Cannot delete "${target.name}" while products are assigned to it.`,
        }
      }
      setCategories((prev) => prev.filter((c) => c.id !== categoryId))
      return { ok: true }
    },
    [categories, products],
  )

  const reorderCategory = useCallback((categoryId: string, direction: 'up' | 'down') => {
    setCategories((prev) => {
      const sorted = [...prev].sort((a, b) => a.displayOrder - b.displayOrder)
      const idx = sorted.findIndex((c) => c.id === categoryId)
      if (idx === -1) return prev
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1
      if (swapIdx < 0 || swapIdx >= sorted.length) return prev
      const temp = sorted[idx]
      sorted[idx] = sorted[swapIdx]
      sorted[swapIdx] = temp
      return sorted.map((cat, i) => ({ ...cat, displayOrder: i + 1 }))
    })
  }, [])

  const updateBusinessConfig = useCallback<OrderingContextValue['updateBusinessConfig']>(
    (patch) => {
      setBusinessConfig((prev) => ({ ...prev, ...patch }))
    },
    [],
  )

  // --------------------------------------------------------------------------
  // Phase 5 QR Code Ordering & Analytics
  // --------------------------------------------------------------------------
  const activateQrCode = useCallback<OrderingContextValue['activateQrCode']>(
    (code) => {
      const normalized = code.trim().toUpperCase()
      const match = qrCodes.find((q) => q.code.toUpperCase() === normalized)
      if (!match) {
        return { ok: false, error: `QR code "${normalized}" was not found.` }
      }
      if (!match.isActive) {
        return {
          ok: false,
          error: `QR code "${normalized}" is currently disabled by an administrator.`,
        }
      }
      const nowIso = new Date().toISOString()
      const updatedMatch: QrCodeEntry = {
        ...match,
        scanCount: match.scanCount + 1,
        lastScannedAt: nowIso,
      }
      setQrCodes((prev) =>
        prev.map((q) => (q.id === match.id ? updatedMatch : q)),
      )
      setActiveQrCode(updatedMatch)
      setSelectedBuildingId(match.buildingId)
      setDeliveryMode(match.deliveryMode)
      return { ok: true, qr: updatedMatch }
    },
    [qrCodes],
  )

  const clearActiveQrCode = useCallback(() => {
    setActiveQrCode(null)
  }, [])

  const createQrCode = useCallback<OrderingContextValue['createQrCode']>(
    (input) => {
      const building =
        buildings.find((b) => b.id === input.buildingId) ?? buildings[0]
      const randomSuffix = Math.random().toString(36).slice(2, 6).toUpperCase()
      const cleanBld = building.id.replace('bld-', '').toUpperCase()
      const cleanZone = input.zoneType.slice(0, 3).toUpperCase()
      const code = `QR-${cleanBld}-F${input.floorNumber}-${cleanZone}-${randomSuffix}`
      const entry: QrCodeEntry = {
        id: `qr-${Date.now()}-${randomSuffix}`,
        code,
        buildingId: building.id,
        buildingName: building.name,
        towerName: building.towerName,
        floorNumber: input.floorNumber,
        officeNumber:
          input.officeNumber.trim() || `${input.zoneType} ${input.floorNumber}`,
        zoneType: input.zoneType,
        label:
          input.label.trim() || `${building.name} • Floor ${input.floorNumber}`,
        deliveryMode: input.deliveryMode,
        isActive: true,
        scanCount: 0,
        orderCount: 0,
        revenueTotal: 0,
        createdAt: new Date().toISOString(),
      }
      setQrCodes((prev) => [entry, ...prev])
      return entry
    },
    [buildings],
  )

  const bulkGenerateQrCodes = useCallback<OrderingContextValue['bulkGenerateQrCodes']>(
    (input) => {
      const building =
        buildings.find((b) => b.id === input.buildingId) ?? buildings[0]
      const cleanBld = building.id.replace('bld-', '').toUpperCase()
      const safeCount = Math.min(25, Math.max(1, input.count))
      const created: QrCodeEntry[] = []
      const nowIso = new Date().toISOString()

      for (let i = 0; i < safeCount; i++) {
        const num = input.startNumber + i
        const suffix = `${input.prefix.trim().toUpperCase()}${num}`
        const rand = Math.random().toString(36).slice(2, 5).toUpperCase()
        created.push({
          id: `qr-${Date.now()}-${i}-${rand}`,
          code: `QR-${cleanBld}-F${input.floorNumber}-${suffix}-${rand}`,
          buildingId: building.id,
          buildingName: building.name,
          towerName: building.towerName,
          floorNumber: input.floorNumber,
          officeNumber: `${input.prefix.trim()}-${num}`,
          zoneType: input.zoneType,
          label: `${building.name} • Floor ${input.floorNumber} • ${input.prefix.trim()} ${num}`,
          deliveryMode: input.deliveryMode,
          isActive: true,
          scanCount: 0,
          orderCount: 0,
          revenueTotal: 0,
          createdAt: nowIso,
        })
      }

      setQrCodes((prev) => [...created, ...prev])
      return created
    },
    [buildings],
  )

  const toggleQrCodeActive = useCallback((qrId: string) => {
    setQrCodes((prev) =>
      prev.map((q) => (q.id === qrId ? { ...q, isActive: !q.isActive } : q)),
    )
    setActiveQrCode((prev) =>
      prev && prev.id === qrId ? { ...prev, isActive: !prev.isActive } : prev,
    )
  }, [])

  const regenerateQrCodeToken = useCallback((qrId: string) => {
    const newSuffix = Math.random().toString(36).slice(2, 7).toUpperCase()
    setQrCodes((prev) =>
      prev.map((q) => {
        if (q.id !== qrId) return q
        const base = q.code.split('-').slice(0, 3).join('-')
        return {
          ...q,
          code: `${base}-${newSuffix}`,
          scanCount: 0,
          orderCount: 0,
          revenueTotal: 0,
        }
      }),
    )
  }, [])

  const deleteQrCode = useCallback((qrId: string) => {
    setQrCodes((prev) => prev.filter((q) => q.id !== qrId))
    setActiveQrCode((prev) => (prev && prev.id === qrId ? null : prev))
  }, [])

  // --------------------------------------------------------------------------
  // Phase 6 Smart Combo Builder & Admin Combo CRUD
  // --------------------------------------------------------------------------
  const addDiscountedBundleItems = useCallback(
    (
      bundleLabel: string,
      entries: { product: Product; quantity: number }[],
      discountPercent: number,
    ) => {
      setCartItems((prev) => {
        const next = [...prev]
        for (const { product, quantity } of entries) {
          const baseUnit = product.discountedPrice ?? product.price
          const discountedUnit = roundCurrency(baseUnit * (1 - discountPercent / 100))
          const instruction = `Combo: ${bundleLabel} (-${discountPercent}%)`
          const cartItemId = buildCartItemKey(product.id, [], instruction)
          const existingIdx = next.findIndex((c) => c.cartItemId === cartItemId)
          if (existingIdx >= 0) {
            next[existingIdx] = {
              ...next[existingIdx],
              quantity: next[existingIdx].quantity + quantity,
            }
          } else {
            next.push({
              cartItemId,
              productId: product.id,
              productName: product.name,
              categoryName: product.categoryName,
              dietaryType: product.dietaryType,
              unitBasePrice: product.price,
              unitEffectivePrice: discountedUnit,
              customizationDelta: 0,
              quantity,
              prepTimeMinutes: product.prepTimeMinutes,
              selectedCustomizations: [],
              specialInstructions: instruction,
              imageGradient: product.imageGradient,
              imageEmoji: product.imageEmoji,
              imageUrl: product.imageUrl,
            })
          }
        }
        return next
      })
      setCartOpen(true)
    },
    [],
  )

  const addComboToCart = useCallback<OrderingContextValue['addComboToCart']>(
    (comboId, addonProductIds = []) => {
      const combo = combos.find((c) => c.id === comboId && c.isActive)
      if (!combo) {
        return { ok: false, error: 'Combo is no longer active.' }
      }
      const bundleEntries: { product: Product; quantity: number }[] = []
      for (const ref of combo.items) {
        const prod = products.find((p) => p.id === ref.productId)
        if (!prod || !prod.isAvailable || prod.stockQuantity < ref.quantity) {
          return {
            ok: false,
            error: `"${prod?.name ?? ref.productId}" in this combo is currently unavailable.`,
          }
        }
        bundleEntries.push({ product: prod, quantity: ref.quantity })
      }
      for (const addonId of addonProductIds) {
        const prod = products.find((p) => p.id === addonId)
        if (prod && prod.isAvailable && prod.stockQuantity > 0) {
          bundleEntries.push({ product: prod, quantity: 1 })
        }
      }

      const pricing = calculateCustomComboPrice(
        bundleEntries,
        combo.discountPercent,
        combo.overridePrice,
      )
      addDiscountedBundleItems(combo.name, bundleEntries, pricing.discountPercent)
      return { ok: true }
    },
    [addDiscountedBundleItems, combos, products],
  )

  const addCustomComboToCart = useCallback<OrderingContextValue['addCustomComboToCart']>(
    (name, items) => {
      if (items.length < 2) {
        return {
          ok: false,
          error: 'Select at least 2 items to unlock automatic combo savings.',
        }
      }
      for (const entry of items) {
        const latest = products.find((p) => p.id === entry.product.id)
        if (!latest || !latest.isAvailable || latest.stockQuantity < entry.quantity) {
          return {
            ok: false,
            error: `"${entry.product.name}" is currently unavailable.`,
          }
        }
      }
      const pricing = calculateCustomComboPrice(items)
      addDiscountedBundleItems(name || 'Custom Office Combo', items, pricing.discountPercent)
      return { ok: true }
    },
    [addDiscountedBundleItems, products],
  )

  const upsertCombo = useCallback((combo: SmartCombo) => {
    setCombos((prev) => {
      const exists = prev.some((c) => c.id === combo.id)
      if (exists) {
        return prev.map((c) => (c.id === combo.id ? combo : c))
      }
      return [combo, ...prev]
    })
  }, [])

  const deleteCombo = useCallback((comboId: string) => {
    setCombos((prev) => prev.filter((c) => c.id !== comboId))
  }, [])

  const upsertCoupon = useCallback((coupon: Coupon, previousCode?: string) => {
    const normalized: Coupon = {
      ...coupon,
      code: coupon.code.trim().toUpperCase(),
      title: coupon.title.trim(),
      description: coupon.description.trim(),
    }
    const targetKey = (previousCode ?? normalized.code).trim().toUpperCase()
    setCoupons((prev) => {
      const exists = prev.some((c) => c.code.toUpperCase() === targetKey)
      if (exists) {
        return prev.map((c) => (c.code.toUpperCase() === targetKey ? normalized : c))
      }
      return [normalized, ...prev]
    })
    if (previousCode && couponCode?.toUpperCase() === targetKey) {
      setCouponCode(normalized.code)
    }
  }, [couponCode])

  const toggleCouponActive = useCallback(
    (code: string) => {
      const target = code.trim().toUpperCase()
      setCoupons((prev) =>
        prev.map((c) =>
          c.code.toUpperCase() === target ? { ...c, isActive: !c.isActive } : c,
        ),
      )
      if (couponCode?.toUpperCase() === target) {
        setCouponCode(null)
      }
    },
    [couponCode],
  )

  const deleteCoupon = useCallback(
    (code: string) => {
      const target = code.trim().toUpperCase()
      setCoupons((prev) => prev.filter((c) => c.code.toUpperCase() !== target))
      if (couponCode?.toUpperCase() === target) {
        setCouponCode(null)
      }
    },
    [couponCode],
  )

  // --------------------------------------------------------------------------
  // Phase 9 Multi-Building & Branch Management
  // --------------------------------------------------------------------------
  const upsertBuilding = useCallback((building: Building) => {
    setBuildings((prev) => {
      const exists = prev.some((b) => b.id === building.id)
      if (exists) {
        return prev.map((b) => (b.id === building.id ? building : b))
      }
      return [...prev, building]
    })
    setQrCodes((prev) =>
      prev.map((q) =>
        q.buildingId === building.id
          ? { ...q, buildingName: building.name, towerName: building.towerName }
          : q,
      ),
    )
  }, [])

  const toggleBuildingDelivery = useCallback((buildingId: string) => {
    setBuildings((prev) =>
      prev.map((b) =>
        b.id === buildingId
          ? { ...b, isDeliveryAvailable: !b.isDeliveryAvailable }
          : b,
      ),
    )
  }, [])

  const deleteBuilding = useCallback(
    (buildingId: string) => {
      if (buildings.length <= 1) {
        return { ok: false, error: 'At least one active building must remain.' }
      }
      setBuildings((prev) => prev.filter((b) => b.id !== buildingId))
      setQrCodes((prev) => prev.filter((q) => q.buildingId !== buildingId))
      setActiveQrCode((prev) =>
        prev && prev.buildingId === buildingId ? null : prev,
      )
      return { ok: true }
    },
    [buildings.length],
  )

  // --------------------------------------------------------------------------
  // Phase 10 Kitchen, Delivery & Peak-Hour Capacity Management
  // --------------------------------------------------------------------------
  const toggleOrderPriority = useCallback((orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, isPriority: !o.isPriority } : o)),
    )
  }, [])

  const reportOrderDelay = useCallback(
    (orderId: string, extraMinutes: number, reason: string) => {
      const safeExtra = Math.max(5, extraMinutes)
      const nowIso = new Date().toISOString()
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o
          const history = o.statusHistory ?? []
          return {
            ...o,
            isDelayed: true,
            delayReason: reason.trim() || 'High kitchen demand',
            estimatedDeliveryMinutes: o.estimatedDeliveryMinutes + safeExtra,
            statusHistory: [
              ...history,
              {
                previousStatus: o.status,
                newStatus: o.status,
                changedAt: nowIso,
                changedBy: 'Kitchen Display',
                note: `Delay reported (+${safeExtra}m): ${reason.trim() || 'High demand'}`,
              },
            ],
          }
        }),
      )
    },
    [],
  )

  const toggleSlotOverride = useCallback((slotId: string) => {
    setDeliverySlots((prev) =>
      prev.map((s) =>
        s.id === slotId
          ? { ...s, isAdminOverrideOpen: !s.isAdminOverrideOpen }
          : s,
      ),
    )
  }, [])

  const updateSlotCapacity = useCallback((slotId: string, maxCapacity: number) => {
    setDeliverySlots((prev) =>
      prev.map((s) =>
        s.id === slotId ? { ...s, maxCapacity: Math.max(1, maxCapacity) } : s,
      ),
    )
  }, [])

  const recordExternalOrder = useCallback((order: OrderRecord) => {
    setOrders((prev) => [order, ...prev])
  }, [])

  const value = useMemo<OrderingContextValue>(
    () => ({
      products,
      categories,
      buildings,
      businessConfig,
      cartItems,
      totals,
      favouriteIds,
      savedAddresses,
      selectedAddressId,
      selectedBuilding,
      deliveryMode,
      couponCode,
      orders,
      isCartOpen,
      setCartOpen,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      toggleFavourite,
      applyCoupon,
      removeCoupon,
      selectAddress,
      selectBuildingId,
      setDeliveryMode,
      saveOfficeAddress,
      deleteSavedAddress,
      reorderFromOrder,
      placeOrder,
      updateOrderStatus,
      updateOrderEstimate,
      assignDeliveryStaff,
      upsertProduct,
      deleteProduct,
      toggleProductAvailability,
      upsertCategory,
      deleteCategory,
      reorderCategory,
      updateBusinessConfig,
      qrCodes,
      activeQrCode,
      activateQrCode,
      clearActiveQrCode,
      createQrCode,
      bulkGenerateQrCodes,
      toggleQrCodeActive,
      regenerateQrCodeToken,
      deleteQrCode,
      combos,
      addComboToCart,
      addCustomComboToCart,
      upsertCombo,
      deleteCombo,
      coupons,
      upsertCoupon,
      toggleCouponActive,
      deleteCoupon,
      upsertBuilding,
      toggleBuildingDelivery,
      deleteBuilding,
      deliverySlots,
      toggleOrderPriority,
      reportOrderDelay,
      toggleSlotOverride,
      updateSlotCapacity,
      recordExternalOrder,
    }),
    [
      products,
      categories,
      buildings,
      businessConfig,
      deliverySlots,
      cartItems,
      totals,
      favouriteIds,
      savedAddresses,
      selectedAddressId,
      selectedBuilding,
      deliveryMode,
      couponCode,
      orders,
      qrCodes,
      activeQrCode,
      combos,
      coupons,
      isCartOpen,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      toggleFavourite,
      applyCoupon,
      removeCoupon,
      selectAddress,
      selectBuildingId,
      saveOfficeAddress,
      deleteSavedAddress,
      reorderFromOrder,
      placeOrder,
      updateOrderStatus,
      updateOrderEstimate,
      assignDeliveryStaff,
      upsertProduct,
      deleteProduct,
      toggleProductAvailability,
      upsertCategory,
      deleteCategory,
      reorderCategory,
      updateBusinessConfig,
      activateQrCode,
      clearActiveQrCode,
      createQrCode,
      bulkGenerateQrCodes,
      toggleQrCodeActive,
      regenerateQrCodeToken,
      deleteQrCode,
      addComboToCart,
      addCustomComboToCart,
      upsertCombo,
      deleteCombo,
      upsertCoupon,
      toggleCouponActive,
      deleteCoupon,
      upsertBuilding,
      toggleBuildingDelivery,
      deleteBuilding,
      toggleOrderPriority,
      reportOrderDelay,
      toggleSlotOverride,
      updateSlotCapacity,
      recordExternalOrder,
    ],
  )

  return <OrderingContext.Provider value={value}>{children}</OrderingContext.Provider>
}
