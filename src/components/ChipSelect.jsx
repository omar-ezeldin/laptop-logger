import React, { useState } from 'react';
import { CheckIcon, PlusIcon } from './Icons.jsx';

export function ChipSelect({
  label,
  options,
  value,
  onChange,
  allowCustom = true,
  customPlaceholder = 'Type custom value...',
}) {
  const isCustomActive = Boolean(value) && !options.includes(value);
  const [showCustomInput, setShowCustomInput] = useState(isCustomActive);

  const handleChipClick = (option) => {
    setShowCustomInput(false);
    if (value === option) {
      onChange('');
    } else {
      onChange(option);
    }
  };

  return (
    <div className="field-group">
      {label && <span className="field-label">{label}</span>}
      <div className="chip-grid" role="group" aria-label={label}>
        {options.map((option) => {
          const selected = value === option;
          return (
            <button
              key={option}
              type="button"
              className={`spec-chip ${selected ? 'is-selected' : ''}`}
              aria-pressed={selected}
              onClick={() => handleChipClick(option)}
            >
              {selected && <CheckIcon size={14} />}
              <span>{option}</span>
            </button>
          );
        })}
        {allowCustom && (
          <button
            type="button"
            className={`spec-chip ${showCustomInput || isCustomActive ? 'is-selected' : ''}`}
            aria-pressed={showCustomInput || isCustomActive}
            onClick={() => setShowCustomInput((prev) => !prev)}
          >
            <PlusIcon size={14} />
            <span>{isCustomActive ? value : 'Custom'}</span>
          </button>
        )}
      </div>

      {allowCustom && (showCustomInput || isCustomActive) && (
        <input
          type="text"
          className="text-input"
          value={value || ''}
          placeholder={customPlaceholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
