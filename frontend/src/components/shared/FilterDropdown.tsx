import { useId } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './Select';
import { cn } from '../../utils/cn';

export interface FilterOption {
  value: string;
  label: string;
}

interface FilterDropdownProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  placeholder?: string;
  className?: string;
}

const ALL_SENTINEL = '__all__';

export function FilterDropdown({
  label,
  value,
  onChange,
  options,
  placeholder,
  className,
}: FilterDropdownProps) {
  const id = useId();
  const selectValue = value === '' ? (placeholder ? ALL_SENTINEL : undefined) : value;

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-text-secondary">
          {label}
        </label>
      )}
      <Select
        value={selectValue}
        onValueChange={(next) => onChange(next === ALL_SENTINEL ? '' : next)}
      >
        <SelectTrigger id={id} aria-label={label || placeholder || 'Filter'}>
          <SelectValue placeholder={placeholder || 'Select...'} />
        </SelectTrigger>
        <SelectContent>
          {placeholder && (
            <SelectItem value={ALL_SENTINEL}>{placeholder}</SelectItem>
          )}
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
