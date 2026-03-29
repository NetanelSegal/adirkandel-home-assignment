import type { PublicUser } from '../types';

type AssigneePickerProps = {
  id: string;
  users: PublicUser[];
  value: string[];
  onChange: (assigneeIds: string[]) => void;
  disabled?: boolean;
};

const labelFor = (u: PublicUser) => u.name?.trim() || u.username;

export function AssigneePicker({
  id,
  users,
  value,
  onChange,
  disabled = false,
}: AssigneePickerProps) {
  const toggle = (userId: string) => {
    if (disabled) return;
    if (value.includes(userId)) {
      onChange(value.filter((x) => x !== userId));
    } else {
      onChange([...value, userId]);
    }
  };

  return (
    <fieldset
      className="border border-gray-200 rounded-lg p-3 bg-gray-50/80"
      disabled={disabled}
      aria-labelledby={`${id}-legend`}
    >
      <legend id={`${id}-legend`} className="text-sm font-medium px-1">
        Assignees
      </legend>
      <div className="mt-2 max-h-40 overflow-y-auto space-y-2" role="group">
        {sortUsers(users).map((user) => (
          <label
            key={user.id}
            className={`flex items-center gap-2 text-sm cursor-pointer ${
              disabled ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <input
              type="checkbox"
              className="rounded border-gray-300"
              checked={value.includes(user.id)}
              onChange={() => toggle(user.id)}
              disabled={disabled}
              aria-checked={value.includes(user.id)}
            />
            <span>{labelFor(user)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function sortUsers(users: PublicUser[]) {
  return [...users].sort((a, b) =>
    labelFor(a).localeCompare(labelFor(b), undefined, {
      sensitivity: 'base',
    }),
  );
}
