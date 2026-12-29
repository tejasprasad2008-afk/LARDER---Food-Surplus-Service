import { ChefHat, ShoppingBag } from 'lucide-react';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { setDemoRole } from './session.js';

/** One-tap demo accounts shown instead of the real sign-in form in mock mode. */
export function DemoSignIn({ onSuccess }) {
  const signIn = (role) => {
    setDemoRole(role);
    onSuccess?.();
  };

  return (
    <section className="mx-auto max-w-md" aria-labelledby="auth-heading">
      <Card className="flex flex-col gap-3">
        <h1 id="auth-heading" className="m-0 text-2xl font-extrabold text-[#1C1917]">
          Sign in
        </h1>
        <p className="m-0 text-base text-[#57534e]">
          Demo mode: no password needed. Orders stay in this browser.
        </p>
        <Button onClick={() => signIn('customer')}>
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
          Continue as demo customer
        </Button>
        <Button variant="leaf" onClick={() => signIn('business')}>
          <ChefHat className="h-5 w-5" aria-hidden="true" />
          Continue as demo kitchen
        </Button>
      </Card>
    </section>
  );
}
