import { MessageCircle } from "lucide-react";

interface WhatsAppButtonProps {
  href?: string;
  orderCode?: string;
  customerName?: string;
  label?: string;
  className?: string;
}

export function WhatsAppButton({
  href,
  orderCode,
  customerName,
  label = "Hubungi Admin via WhatsApp",
  className = "",
}: WhatsAppButtonProps) {
  const adminNumber = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || "6281234567890";
  const defaultMsg = orderCode
    ? `Halo Admin frameflow, saya ${customerName || "Pelanggan"} ingin konfirmasi pesanan *${orderCode}*.`
    : "Halo Admin frameflow, saya ingin bertanya seputar penyewaan/pembelian alat produksi media.";

  const targetUrl =
    href || `https://wa.me/${adminNumber}?text=${encodeURIComponent(defaultMsg)}`;

  return (
    <a
      href={targetUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition ${className}`}
    >
      <MessageCircle className="h-4 w-4" />
      {label}
    </a>
  );
}