"use client"

import * as React from "react"
import { X } from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"

import { cn } from "@/shared/lib/utils"

/* Simple Dialog implementation without Radix primitives to avoid install dep */

interface DialogProps {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    children: React.ReactNode;
}

const DialogContext = React.createContext<{
    open: boolean;
    onOpenChange: (open: boolean) => void;
} | null>(null);

export const Dialog: React.FC<DialogProps> = ({ open, onOpenChange, children }) => {
    // If controlled, use props, else use internal state (simplified)
    const [isOpen, setIsOpen] = React.useState(open || false);

    React.useEffect(() => {
        if (open !== undefined) setIsOpen(open);
    }, [open]);

    const handleOpenChange = (newOpen: boolean) => {
        setIsOpen(newOpen);
        onOpenChange?.(newOpen);
    };

    return (
        <DialogContext.Provider value={{ open: isOpen, onOpenChange: handleOpenChange }}>
            {children}
        </DialogContext.Provider>
    );
};

export const DialogTrigger: React.FC<{ asChild?: boolean; children: React.ReactNode }> = ({ asChild, children }) => {
    const context = React.useContext(DialogContext);
    if (!context) throw new Error("DialogTrigger must be used within Dialog");

    // If asChild is true, we clone the child and add onClick
    if (asChild && React.isValidElement(children)) {
        return React.cloneElement(children as React.ReactElement<any>, {
            onClick: (e: React.MouseEvent) => {
                (children as React.ReactElement<any>).props.onClick?.(e);
                context.onOpenChange(true);
            }
        });
    }

    return (
        <button onClick={() => context.onOpenChange(true)}>
            {children}
        </button>
    );
};

export const DialogContent: React.FC<{ children: React.ReactNode; className?: string; hideCloseButton?: boolean }> = ({ children, className, hideCloseButton }) => {
    const context = React.useContext(DialogContext);
    if (!context) throw new Error("DialogContent must be used within Dialog");

    return (
        <AnimatePresence>
            {context.open && (
                <div className="fixed inset-0 z-[10001] flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="fixed inset-0 z-[10000] bg-black/80 backdrop-blur-sm"
                        onClick={() => context.onOpenChange(false)}
                    />

                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className={cn(
                            "relative z-[10001] flex flex-col w-full max-w-lg bg-[#121212] shadow-2xl rounded-xl border border-white/10 overflow-hidden shadow-[0_24px_50px_rgba(0,0,0,0.9)] p-6 space-y-4",
                            className
                        )}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                        {children}
                        {!hideCloseButton && (
                            <button
                                onClick={() => context.onOpenChange(false)}
                                className="absolute right-4 top-4 rounded-full p-1 text-zinc-400 hover:text-white hover:bg-white/5 transition-all opacity-70 hover:opacity-100 focus:outline-none focus:ring-1 focus:ring-white disabled:pointer-events-none"
                            >
                                <X className="h-4 w-4" />
                                <span className="sr-only">Close</span>
                            </button>
                        )}
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

export const DialogHeader: React.FC<{ className?: string; children: React.ReactNode }> = ({ className, children }) => (
    <div className={cn("flex flex-col space-y-1.5 text-center sm:text-left", className)}>
        {children}
    </div>
)

export const DialogTitle: React.FC<{ className?: string; children: React.ReactNode }> = ({ className, children }) => (
    <h2 className={cn("text-xl font-bold text-white", className)}>
        {children}
    </h2>
)

export const DialogDescription: React.FC<{ className?: string; children: React.ReactNode }> = ({ className, children }) => (
    <p className={cn("text-white/50 text-sm leading-relaxed", className)}>
        {children}
    </p>
)

export const DialogFooter: React.FC<{ className?: string; children: React.ReactNode }> = ({ className, children }) => (
    <div className={cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", className)}>
        {children}
    </div>
)
