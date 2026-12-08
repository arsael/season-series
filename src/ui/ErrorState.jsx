import { AlertCircle, RotateCcw } from "lucide-react";

export function ErrorState({ message, onRetry }) {
  return (
    <div className="empty-state" role="alert">
      <div className="empty-icon">
        <AlertCircle />
      </div>
      <h2>Не удалось загрузить</h2>
      <p>{message}</p>
      <button className="button secondary" onClick={onRetry}>
        <RotateCcw size={17} />
        Попробовать ещё раз
      </button>
    </div>
  );
}
