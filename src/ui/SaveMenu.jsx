import { statusIcons, statuses } from "./shared.mjs";
import { Check, X } from "lucide-react";

export function SaveMenu({ show, onSave, onRemove, onClose }) {
  return (
    <div className="save-menu" role="menu" aria-label="Добавить в коллекцию">
      {Object.entries(statuses).map(([key, label]) => {
        const Icon = statusIcons[key];
        return (
          <button
            key={key}
            role="menuitem"
            onClick={() => {
              onSave(show, key);
              onClose();
            }}
          >
            <Icon size={16} />
            {label}
            {show.library?.status === key && (
              <Check size={15} className="menu-check" />
            )}
          </button>
        );
      })}
      {show.library && (
        <>
          <div className="menu-separator" />
          <button
            role="menuitem"
            className="danger-text"
            onClick={() => {
              onRemove(show);
              onClose();
            }}
          >
            <X size={16} />
            Убрать из коллекции
          </button>
        </>
      )}
    </div>
  );
}
