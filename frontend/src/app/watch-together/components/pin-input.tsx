'use client';

import React from 'react';

interface PinInputProps {
    length?: number;
    value: string;
    onChange: (value: string) => void;
    onSubmit?: () => void;
}

export const PinInput: React.FC<PinInputProps> = ({
    length = 6,
    value,
    onChange,
    onSubmit,
}) => {
    return (
        <div className="flex gap-2 sm:gap-4 justify-center">
            {Array.from({ length }, (_, index) => (
                <div key={index} className="relative group">
                    <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        autoComplete="off"
                        className="w-12 h-14 sm:w-16 sm:h-20 md:w-20 md:h-24 bg-transparent border-2 border-white/20 group-hover:border-white/40 focus:border-white text-center text-2xl sm:text-3xl md:text-5xl font-bold text-white transition-all outline-none"
                        value={value[index] || ''}
                        id={`otp-${index}`}
                        onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9]/g, '');
                            if (!val) return;

                            const newCode = value.split('');
                            newCode[index] = val.slice(-1);
                            const combined = newCode.join('');
                            onChange(combined);

                            if (index < length - 1) {
                                document.getElementById(`otp-${index + 1}`)?.focus();
                            }
                        }}
                        onPaste={(e) => {
                            e.preventDefault();
                            const pastedData = e.clipboardData.getData('text');
                            const digitsOnly = pastedData.replace(/[^0-9]/g, '').slice(0, length);
                            if (digitsOnly.length > 0) {
                                onChange(digitsOnly);
                                const focusIndex = Math.min(digitsOnly.length - 1, length - 1);
                                setTimeout(() => {
                                    const focusInput = document.getElementById(`otp-${focusIndex}`);
                                    if (focusInput) {
                                        focusInput.focus();
                                    }
                                }, 0);
                            }
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Backspace' && !value[index] && index > 0) {
                                document.getElementById(`otp-${index - 1}`)?.focus();
                                const newCode = value.split('');
                                newCode[index - 1] = '';
                                onChange(newCode.join(''));
                            } else if (e.key === 'Backspace' && value[index]) {
                                const newCode = value.split('');
                                newCode[index] = '';
                                onChange(newCode.join(''));
                            } else if (e.key === 'Enter') {
                                onSubmit?.();
                            }
                        }}
                    />
                </div>
            ))}
        </div>
    );
};
