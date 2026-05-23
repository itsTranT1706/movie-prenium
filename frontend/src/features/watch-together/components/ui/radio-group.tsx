"use client"

import * as React from "react"
import { Circle } from "lucide-react"

import { cn } from "@/shared/lib/utils"

/* Simplified RadioGroup without Radix */

const RadioGroupContext = React.createContext<{
    value: string;
    onValueChange: (value: string) => void;
} | null>(null);

export const RadioGroup = React.forwardRef<
    HTMLDivElement,
    { value?: string; defaultValue?: string; onValueChange?: (value: string) => void } & React.HTMLAttributes<HTMLDivElement>
>(({ className, value, defaultValue, onValueChange, ...props }, ref) => {
    const [val, setVal] = React.useState(value || defaultValue);

    React.useEffect(() => {
        if (value !== undefined) setVal(value);
    }, [value]);

    const handleValueChange = (newValue: string) => {
        setVal(newValue);
        onValueChange?.(newValue);
    };

    return (
        <RadioGroupContext.Provider value={{ value: val!, onValueChange: handleValueChange }}>
            <div className={cn("grid gap-2", className)} ref={ref} {...props} />
        </RadioGroupContext.Provider>
    )
})
RadioGroup.displayName = "RadioGroup"

export const RadioGroupItem = React.forwardRef<
    HTMLButtonElement,
    { value: string } & React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, value, ...props }, ref) => {
    const context = React.useContext(RadioGroupContext);
    const checked = context?.value === value;

    return (
        <button
            type="button"
            role="radio"
            aria-checked={checked}
            data-state={checked ? "checked" : "unchecked"}
            onClick={() => context?.onValueChange(value)}
            className={cn(
                "aspect-square h-4 w-4 rounded-full border border-primary text-primary ring-offset-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center",
                className
            )}
            ref={ref}
            {...props}
        >
            {checked && (
                <Circle className="h-2.5 w-2.5 fill-current text-current" />
            )}
        </button>
    )
})
RadioGroupItem.displayName = "RadioGroupItem"

export { }
