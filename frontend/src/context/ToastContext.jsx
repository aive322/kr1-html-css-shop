import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ToastContext = createContext(() => {});

function SiteToast({ toast, close }) {
  const { id, text, icon } = toast;
  useEffect(() => {
    const timer = setTimeout(() => close(id), 5000);
    return () => clearTimeout(timer);
  }, [close, id]);

  return (
    <div className="site-toast">
      <i className={`bi ${icon}`} aria-hidden="true"></i>
      <span>{text}</span>
      <button type="button" className="site-toast__close" aria-label="Закрыть уведомление" onClick={() => close(id)}>
        <i className="bi bi-x-lg" aria-hidden="true"></i>
      </button>
    </div>
  );
}

// Всплывающие уведомления в углу экрана («Добавлено в корзину» и т. п.).
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [announcement, setAnnouncement] = useState(null);
  const nextId = useRef(1);

  const close = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const toast = useCallback((text, icon = 'bi-check-circle-fill') => {
    const message = { id: nextId.current++, text, icon };
    setToasts((list) => [...list.slice(-2), message]);
    setAnnouncement(message);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="visually-hidden" role="status" aria-atomic="true">
        {announcement && <span key={announcement.id}>{announcement.text}</span>}
      </div>
      <div className="toast-stack">
        {toasts.map((message) => <SiteToast key={message.id} toast={message} close={close} />)}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
