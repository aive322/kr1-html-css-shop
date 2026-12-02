import { useFavorites } from '../context/FavoritesContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function FavoriteButton({ product, className = '' }) {
  const { has, toggle } = useFavorites();
  const toast = useToast();
  const active = has(product.id);
  return (
    <button
      type="button"
      className={`favorite-btn ${active ? 'is-active' : ''} ${className}`}
      aria-pressed={active}
      aria-label={`${active ? 'Убрать из избранного' : 'Добавить в избранное'}: ${product.title}`}
      onClick={() => {
        toggle(product.id);
        toast(active ? `«${product.title}» удалён из избранного` : `«${product.title}» добавлен в избранное`,
          active ? 'bi-heart' : 'bi-heart-fill');
      }}
    >
      <i className={`bi ${active ? 'bi-heart-fill' : 'bi-heart'}`} aria-hidden="true"></i>
    </button>
  );
}
