import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { removeFromCart, setCartQuantity } from './cartStore.js';
import { useCartLines } from './useCartLines.js';

const stepClass =
  'inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#dce3d8] bg-[#FFFFFF] text-[#1C1917] disabled:opacity-40';

/** The bag: review lines, change quantity, remove, continue to checkout. */
export function CartPage() {
  const navigate = useNavigate();
  const { lines, available, loading, total, savings } = useCartLines();

  if (lines.length === 0) {
    return (
      <Card className="mx-auto max-w-xl text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-[#14532D]" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-[#1C1917]">Your bag is empty</h1>
        <Link className="text-base font-semibold text-[#14532D] underline" to="/browse">
          Browse nearby deals
        </Link>
      </Card>
    );
  }

  if (loading) return <Skeleton height="240px" />;

  return (
    <section className="mx-auto max-w-3xl space-y-5" aria-labelledby="cart-heading">
      <h1 id="cart-heading" className="m-0 text-3xl font-bold text-[#1C1917]">
        Your bag
      </h1>

      {lines.map(({ listingId, listing, quantity }) =>
        listing ? (
          <Card key={listingId} className="flex flex-wrap items-center gap-4">
            {listing.image_url ? (
              <img
                src={listing.image_url}
                alt=""
                className="h-20 w-20 rounded-xl object-cover"
                width={80}
                height={80}
              />
            ) : null}
            <div className="min-w-[180px] flex-1">
              <Link className="text-lg font-bold text-[#1C1917]" to={`/listings/${listingId}`}>
                {listing.title}
              </Link>
              <p className="m-0 text-sm text-[#57534e]">{listing.business_name}</p>
              <p className="m-0 text-sm font-semibold text-[#14532D]">
                ₹{listing.current_price} each
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className={stepClass}
                aria-label={`Decrease quantity of ${listing.title}`}
                disabled={quantity <= 1}
                onClick={() => setCartQuantity(listingId, quantity - 1)}
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="w-8 text-center text-lg font-bold">{quantity}</span>
              <button
                type="button"
                className={stepClass}
                aria-label={`Increase quantity of ${listing.title}`}
                disabled={quantity >= Math.min(10, listing.quantity_left)}
                onClick={() => setCartQuantity(listingId, quantity + 1)}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className={stepClass}
                aria-label={`Remove ${listing.title}`}
                onClick={() => removeFromCart(listingId)}
              >
                <Trash2 className="h-4 w-4 text-[#C2371B]" aria-hidden="true" />
              </button>
            </div>
          </Card>
        ) : (
          <Card key={listingId} className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0 text-base text-[#C2371B]">An item is sold out or no longer live.</p>
            <Button variant="secondary" onClick={() => removeFromCart(listingId)}>
              Remove
            </Button>
          </Card>
        )
      )}

      <Card className="space-y-3 bg-[#F3F6F1]">
        <p className="m-0 flex justify-between text-xl font-bold text-[#1C1917]">
          <span>Pay at counter</span>
          <span>₹{total}</span>
        </p>
        {savings > 0 ? (
          <p className="m-0 text-base font-semibold text-[#14532D]">You save ₹{savings}</p>
        ) : null}
        <Button
          className="w-full"
          disabled={available.length === 0}
          onClick={() => navigate('/checkout')}
        >
          Continue to checkout
        </Button>
      </Card>
    </section>
  );
}
