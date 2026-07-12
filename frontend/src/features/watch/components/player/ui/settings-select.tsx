import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export const SettingsSelect = ({ value, onChange, options }: { value: string, onChange: (v: string) => void, options: {value: string, label: string}[] }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
  
    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
          setIsOpen(false);
        }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);
  
    const selectedOption = options.find(o => o.value === value) || options[0];
  
    return (
      <div className="relative" ref={dropdownRef}>
        <div 
          onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}
          className="w-full bg-transparent hover:bg-white/10 text-white text-[11px] p-2 rounded-lg outline-none cursor-pointer transition-colors border border-white/50 flex items-center justify-between"
        >
          <span className="truncate">{selectedOption?.label}</span>
          <ChevronDown size={14} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </div>
        
        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-black/90 backdrop-blur-md border border-white/20 rounded-lg overflow-hidden z-50 shadow-xl">
            {options.map((option) => (
              <div
                key={option.value}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className={`px-3 py-2 text-[11px] text-white cursor-pointer hover:bg-white/20 transition-colors ${value === option.value ? 'bg-white/10 font-bold text-yellow-500' : ''}`}
              >
                {option.label}
              </div>
            ))}
          </div>
        )}
      </div>
    );
};
