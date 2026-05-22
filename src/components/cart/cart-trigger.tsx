'use client';
import { SheetTrigger } from "@/components/ui/sheet";
import { Button } from "../ui/button";
import { ShoppingCart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type CartTriggerProps = {
    itemCount: number;
}

export function CartTrigger({ itemCount }: CartTriggerProps) {
    return (
        <SheetTrigger asChild>
            <motion.div
                className="fixed bottom-8 right-8 z-50"
                initial={{ scale: 0, y: 50 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.5 }}
            >
                <Button 
                    size="lg" 
                    className="rounded-full shadow-lg h-16 w-16 relative flex items-center justify-center p-0"
                >
                    {/* تأكد من وجود الـ icon */}
                    <ShoppingCart 
                        className="h-7 w-7" 
                        strokeWidth={2}
                        aria-label="Shopping Cart"
                    />
                    
                    {/* العداد */}
                    <AnimatePresence>
                        {itemCount > 0 && (
                            <motion.span
                                className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full h-7 w-7 flex items-center justify-center text-sm font-bold border-2 border-background"
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                exit={{ scale: 0 }}
                                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                            >
                                {itemCount > 99 ? '99+' : itemCount}
                            </motion.span>
                        )}
                    </AnimatePresence>
                </Button>
            </motion.div>
        </SheetTrigger>
    );
}
