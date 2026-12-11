import { AGE_WINDOW_OPTIONS, type AgeWindow } from '../../lib/jobAge';

interface AgeWindowFilterProps {
  value: AgeWindow;
  onChange: (value: AgeWindow) => void;
}

export function AgeWindowFilter({ value, onChange }: AgeWindowFilterProps) {
  return (
    <div className="age-filter-group" role="group" aria-label="Filter by job age">
      {AGE_WINDOW_OPTIONS.map((option) => {
        const isActive = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            className={`age-filter-btn ${isActive ? 'is-active' : ''}`}
            aria-pressed={isActive}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
