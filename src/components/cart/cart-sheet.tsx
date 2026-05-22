'use client';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetFooter,
} from "@/components/ui/sheet"
import type { CartItem } from "@/types";
import { Button } from "../ui/button";
import { ScrollArea } from "../ui/scroll-area";
import Image from "next/image";
import { Separator } from "../ui/separator";
import { MinusCircle, PlusCircle, ShoppingCart, Trash2, Phone, X } from "lucide-react";
import { useMemo } from "react";
import Link from "next/link";

type CartSheetProps = {
    children: React.ReactNode;
    cartItems: CartItem[];
    onUpdateQuantity: (itemId: string, priceLabel: string, quantity: number, addonLabel?: string) => void;
    restaurantPhone: string;
};

export function CartSheet({ children, cartItems, onUpdateQuantity, restaurantPhone }: CartSheetProps) {

    const total = useMemo(() => {
        return cartItems.reduce((sum, item) => {
            const addonPrice = item.addon?.option.price || 0;
            return sum + (item.price.price + addonPrice) * item.quantity;
        }, 0);
    }, [cartItems]);

    return (
        <Sheet>
            {children}
            <SheetContent className="flex flex-col">
                <SheetHeader>
                    <SheetTitle>سلة الطلبات</SheetTitle>
                </SheetHeader>
                {cartItems.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
                        <ShoppingCart className="w-16 h-16 text-muted-foreground" strokeWidth={1} />
                        <p className="text-muted-foreground">سلة طلباتك فارغة.</p>
                        <p className="text-sm text-muted-foreground">أضف بعض الأصناف الشهية من المنيو!</p>
                    </div>
                ) : (
                    <>
                        <ScrollArea className="flex-1 -mx-6 px-6">
                            <div className="space-y-3">
                                {cartItems.map(item => {
                                    const addonPrice = item.addon?.option.price || 0;
                                    const unitTotal = item.price.price + addonPrice;
                                    const addonKey = item.addon?.option.label || '';
                                    return (
                                        <div key={`${item.itemId}-${item.price.label}-${addonKey}`} className="flex items-center gap-3">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-6 w-6 text-muted-foreground hover:text-destructive shrink-0"
                                                onClick={() => onUpdateQuantity(item.itemId, item.price.label, 0, addonKey)}
                                            >
                                                <X className="w-4 h-4" />
                                            </Button>
                                            <Image src={item.image} alt={item.name} width={48} height={48} className="rounded-md object-cover w-12 h-12" />
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-semibold truncate">{item.name}</p>
                                                <p className="text-xs text-muted-foreground">{item.price.label}</p>
                                                {item.addon && (
                                                    <span className="inline-block mt-1 text-[10px] font-semibold bg-primary/15 text-primary px-2 py-0.5 rounded-full border border-primary/20">
                                                        السعر شامل {item.addon.name}
                                                    </span>
                                                )}
                                                <p className="text-xs font-bold text-primary">{unitTotal} ج.م</p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onUpdateQuantity(item.itemId, item.price.label, item.quantity + 1, addonKey)}>
                                                    <PlusCircle className="w-4 h-4" />
                                                </Button>
                                                <span>{item.quantity}</span>
                                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onUpdateQuantity(item.itemId, item.price.label, item.quantity - 1, addonKey)}>
                                                    <MinusCircle className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </ScrollArea>
                        <SheetFooter className="mt-4">
                            <div className="w-full space-y-4">
                                <Separator />
                                <div className="flex justify-between items-center text-base font-bold">
                                    <span>الإجمالي</span>
                                    <span>{total} ج.م</span>
                                </div>
                                <Button asChild size="lg" className="w-full">
                                    <Link href={`tel:${restaurantPhone}`}>
                                        <Phone className="ml-2 h-5 w-5" />
                                        اطلب الآن
                                    </Link>
                                </Button>
                                <p className="text-center text-xs text-muted-foreground">
                                    اضغط للاتصال وطلب اوردرك مباشرة.
                                </p>
                            </div>
                        </SheetFooter>
                    </>
                )}
            </SheetContent>
        </Sheet>
    );
}