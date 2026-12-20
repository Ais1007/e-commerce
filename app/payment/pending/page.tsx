import { redirect } from 'next/navigation';

export default function PaymentPendingPage() {
  redirect('/orders');
}
